import "server-only";

import { storedProposalPayloadSchema } from "@/lib/agent/schemas";
import {
  canTransitionActionStatus,
  isProposalStale,
} from "@/lib/agent/state-machine";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  ActionStatus,
  AgentAction,
  AgentActionExecutionResult,
  BudgetProposalPayload,
  Json,
} from "@/types/database";
import { ServiceError } from "@/server/services/errors";

interface RawActionRow {
  id: string;
  session_id: string;
  user_id: string;
  action_type: "propose_budget";
  payload: Json;
  status: ActionStatus;
  execution_result: Json | null;
  error_message: string | null;
  approved_at: string | null;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
}

function parseExecutionResult(
  raw: Json | null
): AgentActionExecutionResult | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.applied_count === "number" &&
    typeof obj.period_start === "string" &&
    typeof obj.period_end === "string"
  ) {
    return {
      applied_count: obj.applied_count,
      period_start: obj.period_start,
      period_end: obj.period_end,
    };
  }
  return null;
}

export function parseAgentActionRow(row: RawActionRow): AgentAction {
  const parsedPayload = storedProposalPayloadSchema.safeParse(row.payload);
  const payload: BudgetProposalPayload = parsedPayload.success
    ? parsedPayload.data
    : {
        period_start: "",
        period_end: "",
        summary: "Format payload proposal tidak valid.",
        items: [],
      };

  return {
    id: row.id,
    session_id: row.session_id,
    user_id: row.user_id,
    action_type: row.action_type,
    payload,
    status: row.status,
    execution_result: parseExecutionResult(row.execution_result),
    error_message: row.error_message,
    approved_at: row.approved_at,
    executed_at: row.executed_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listUserAgentActions(
  userId: string,
  status?: ActionStatus
): Promise<AgentAction[]> {
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("agent_actions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) {
    throw new ServiceError(500, "Gagal memuat daftar proposal Agent.");
  }

  return (data ?? []).map((row) => parseAgentActionRow(row));
}

export async function getUserAgentActionById(
  userId: string,
  actionId: string
): Promise<AgentAction | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("agent_actions")
    .select("*")
    .eq("id", actionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }
  return parseAgentActionRow(data);
}

export async function approveAgentBudgetAction(
  userId: string,
  actionId: string
): Promise<{ action: AgentAction; appliedCount: number }> {
  const supabase = await createServerSupabaseClient();

  const { data: row, error: fetchError } = await supabase
    .from("agent_actions")
    .select("*")
    .eq("id", actionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (fetchError) {
    throw new ServiceError(500, "Gagal memeriksa proposal budget.");
  }
  if (!row) {
    throw new ServiceError(404, "Proposal tidak ditemukan pada akun Anda.");
  }

  if (
    row.status !== "pending" ||
    !canTransitionActionStatus(row.status, "approved")
  ) {
    throw new ServiceError(
      409,
      `Proposal sudah berstatus "${row.status}" dan tidak dapat dijalankan ulang.`,
      "ALREADY_PROCESSED"
    );
  }

  const parsedPayload = storedProposalPayloadSchema.safeParse(row.payload);
  if (!parsedPayload.success) {
    throw new ServiceError(
      400,
      "Isi proposal tidak valid. Silakan susun ulang proposal."
    );
  }
  const payload = parsedPayload.data;

  // Validasi ulang kepemilikan kategori dan snapshot budget sebelum memanggil RPC atomik.
  const [{ data: expenseCats, error: catError }, { data: currentBudgets, error: budgetError }] =
    await Promise.all([
      supabase
        .from("categories")
        .select("id")
        .eq("user_id", userId)
        .eq("type", "expense"),
      supabase
        .from("budgets")
        .select("category_id, limit_amount")
        .eq("user_id", userId)
        .eq("period_start", payload.period_start)
        .eq("period_end", payload.period_end),
    ]);

  if (catError || budgetError) {
    throw new ServiceError(500, "Gagal memvalidasi ulang data budget terkini.");
  }

  const validExpenseCategoryIds = new Set(
    (expenseCats ?? []).map((cat) => cat.id)
  );
  const currentBudgetsByCategory = new Map<string, number>(
    (currentBudgets ?? []).map((b) => [b.category_id, Number(b.limit_amount)])
  );

  const staleCheck = isProposalStale({
    payload,
    createdAt: row.created_at,
    currentBudgetsByCategory,
    validExpenseCategoryIds,
  });

  if (staleCheck.stale) {
    throw new ServiceError(
      409,
      staleCheck.reason ??
        "Proposal sudah usang. Silakan susun ulang proposal.",
      "STALE_PROPOSAL"
    );
  }

  // Eksekusi atomik & idempoten di PostgreSQL (mengunci baris dengan FOR UPDATE).
  const { data: rpcResult, error: rpcError } = await supabase.rpc(
    "approve_and_apply_budget_action",
    { p_action_id: actionId }
  );

  if (rpcError) {
    if (rpcError.code === "55000") {
      throw new ServiceError(
        409,
        "Proposal sudah diproses sebelumnya dan tidak dijalankan dua kali.",
        "ALREADY_PROCESSED"
      );
    }

    await supabase
      .from("agent_actions")
      .update({
        status: "failed",
        error_message: "Gagal menerapkan perubahan budget ke database.",
      })
      .eq("id", actionId)
      .eq("user_id", userId)
      .eq("status", "pending");

    throw new ServiceError(
      500,
      "Gagal menerapkan proposal budget. Perubahan dibatalkan agar data tetap aman."
    );
  }

  const resultObj =
    rpcResult && typeof rpcResult === "object" && !Array.isArray(rpcResult)
      ? (rpcResult as Record<string, unknown>)
      : {};

  const updatedRow = resultObj.action as RawActionRow | undefined;
  const appliedCount =
    typeof resultObj.applied_count === "number"
      ? resultObj.applied_count
      : payload.items.length;

  if (updatedRow) {
    return {
      action: parseAgentActionRow(updatedRow),
      appliedCount,
    };
  }

  const refreshed = await getUserAgentActionById(userId, actionId);
  if (!refreshed) {
    throw new ServiceError(500, "Proposal diterapkan tetapi gagal dimuat ulang.");
  }
  return { action: refreshed, appliedCount };
}

export async function rejectAgentAction(
  userId: string,
  actionId: string
): Promise<AgentAction> {
  const supabase = await createServerSupabaseClient();

  const { data: existing, error: fetchError } = await supabase
    .from("agent_actions")
    .select("*")
    .eq("id", actionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (fetchError) {
    throw new ServiceError(500, "Gagal memeriksa proposal budget.");
  }
  if (!existing) {
    throw new ServiceError(404, "Proposal tidak ditemukan pada akun Anda.");
  }

  if (
    existing.status !== "pending" ||
    !canTransitionActionStatus(existing.status, "rejected")
  ) {
    throw new ServiceError(
      409,
      `Proposal sudah berstatus "${existing.status}" dan tidak dapat ditolak lagi.`,
      "ALREADY_PROCESSED"
    );
  }

  const { data: updated, error: updateError } = await supabase
    .from("agent_actions")
    .update({ status: "rejected" })
    .eq("id", actionId)
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (updateError) {
    throw new ServiceError(500, "Gagal menolak proposal budget.");
  }
  if (!updated) {
    throw new ServiceError(
      409,
      "Proposal sudah diproses sebelumnya.",
      "ALREADY_PROCESSED"
    );
  }

  return parseAgentActionRow(updated);
}
