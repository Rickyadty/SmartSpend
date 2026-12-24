import "server-only";

import {
  ALLOWLISTED_TOOL_NAMES,
  analyzeExpensesArgsSchema,
  calculateSavingsArgsSchema,
  getBudgetSummaryArgsSchema,
  getTransactionsArgsSchema,
  proposeBudgetArgsSchema,
} from "@/lib/agent/schemas";
import { calculateSavingsCapacity } from "@/lib/finance/savings-calculations";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { fromCents, toCents } from "@/lib/utils/currency";
import type {
  AgentAction,
  BudgetProposalItem,
  BudgetProposalPayload,
  Category,
  Json,
} from "@/types/database";
import { listUserBudgetsWithUsage } from "@/server/services/budgets";
import { listUserCategories } from "@/server/services/categories";
import { getDashboardSummary } from "@/server/services/dashboard";
import { listUserTransactions } from "@/server/services/transactions";

export interface AgentStepLog {
  tool: string;
  label: string;
  status: "completed" | "blocked" | "error";
  detail?: string;
}

export interface ToolExecutionResult {
  ok: boolean;
  data?: Record<string, unknown>;
  error?: string;
  step: AgentStepLog;
  createdProposal?: AgentAction;
}

const TOOL_LABELS: Record<string, string> = {
  get_transactions: "Mengambil transaksi",
  get_budget_summary: "Membaca ringkasan budget",
  analyze_expenses: "Menganalisis pengeluaran",
  calculate_savings_capacity: "Menghitung kapasitas tabungan",
  propose_budget: "Menyusun proposal budget",
  apply_budget: "Memblokir eksekusi langsung",
};

function isAllowlistedTool(name: string): boolean {
  return (ALLOWLISTED_TOOL_NAMES as readonly string[]).includes(name);
}

export async function executeAllowlistedTool(params: {
  toolName: string;
  rawArgs: unknown;
  userId: string;
  sessionId: string;
}): Promise<ToolExecutionResult> {
  const { toolName, rawArgs, userId, sessionId } = params;
  const label = TOOL_LABELS[toolName] ?? `Menolak tool ${toolName}`;

  if (!isAllowlistedTool(toolName)) {
    return {
      ok: false,
      error: "Tool tidak dikenal dan ditolak oleh server.",
      step: {
        tool: toolName,
        label,
        status: "blocked",
        detail: "Tool berada di luar allowlist.",
      },
    };
  }

  // apply_budget tidak pernah boleh dieksekusi langsung oleh model LLM.
  if (toolName === "apply_budget") {
    return {
      ok: false,
      error:
        "Perubahan budget tidak dapat diterapkan langsung oleh Agent. Pengguna wajib menekan tombol Setujui pada kartu proposal.",
      step: {
        tool: toolName,
        label,
        status: "blocked",
        detail: "Menunggu persetujuan eksplisit pengguna lewat tombol.",
      },
    };
  }

  try {
    if (toolName === "get_transactions") {
      const parsed = getTransactionsArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return {
          ok: false,
          error: `Argumen get_transactions tidak valid: ${parsed.error.issues[0]?.message ?? "periksa kembali input"}`,
          step: { tool: toolName, label, status: "error", detail: "Argumen tidak valid." },
        };
      }

      const { start_date, end_date, type, category_name, limit } = parsed.data;
      let categoryId: string | undefined;
      if (category_name) {
        const categories = await listUserCategories(userId);
        const match = categories.find(
          (cat) => cat.name.toLowerCase() === category_name.toLowerCase()
        );
        if (match) {
          categoryId = match.id;
        }
      }

      const result = await listUserTransactions(userId, {
        startDate: start_date,
        endDate: end_date,
        type,
        categoryId,
        limit: limit ?? 50,
      });

      return {
        ok: true,
        data: {
          start_date,
          end_date,
          summary: result.summary,
          transactions: result.transactions.map((tx) => ({
            date: tx.transaction_date,
            type: tx.type,
            category_name: tx.category_name,
            amount: tx.amount,
            description: tx.description.slice(0, 80),
          })),
        },
        step: {
          tool: toolName,
          label,
          status: "completed",
          detail: `${result.transactions.length} transaksi (${start_date} s.d. ${end_date})`,
        },
      };
    }

    if (toolName === "get_budget_summary") {
      const parsed = getBudgetSummaryArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return {
          ok: false,
          error: `Argumen get_budget_summary tidak valid: ${parsed.error.issues[0]?.message ?? "periksa kembali periode"}`,
          step: { tool: toolName, label, status: "error", detail: "Argumen tidak valid." },
        };
      }

      const [budgetData, expenseCategories] = await Promise.all([
        listUserBudgetsWithUsage(userId, parsed.data.period),
        listUserCategories(userId, "expense"),
      ]);

      return {
        ok: true,
        data: {
          period: parsed.data.period,
          summary: budgetData.summary,
          budgets: budgetData.items,
          available_expense_categories: expenseCategories.map((c) => ({
            category_id: c.id,
            category_name: c.name,
          })),
        },
        step: {
          tool: toolName,
          label,
          status: "completed",
          detail: `${budgetData.items.length} budget aktif pada ${parsed.data.period}`,
        },
      };
    }

    if (toolName === "analyze_expenses") {
      const parsed = analyzeExpensesArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return {
          ok: false,
          error: `Argumen analyze_expenses tidak valid: ${parsed.error.issues[0]?.message ?? "periksa kembali periode"}`,
          step: { tool: toolName, label, status: "error", detail: "Argumen tidak valid." },
        };
      }

      const [dashboard, expenseCategories] = await Promise.all([
        getDashboardSummary(userId, parsed.data.period),
        listUserCategories(userId, "expense"),
      ]);

      return {
        ok: true,
        data: {
          period: dashboard.period,
          monthly_allowance: dashboard.profile.monthly_allowance,
          summary: dashboard.summary,
          expense_breakdown: dashboard.expenseBreakdown,
          budgets: dashboard.budgets.items,
          available_expense_categories: expenseCategories.map((c) => ({
            category_id: c.id,
            category_name: c.name,
          })),
        },
        step: {
          tool: toolName,
          label,
          status: "completed",
          detail: `${dashboard.expenseBreakdown.length} kategori pengeluaran dianalisis (${parsed.data.period})`,
        },
      };
    }

    if (toolName === "calculate_savings_capacity") {
      const parsed = calculateSavingsArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return {
          ok: false,
          error: `Argumen calculate_savings_capacity tidak valid: ${parsed.error.issues[0]?.message ?? "periksa kembali input"}`,
          step: { tool: toolName, label, status: "error", detail: "Argumen tidak valid." },
        };
      }

      const dashboard = await getDashboardSummary(userId, parsed.data.period);
      const capacity = calculateSavingsCapacity({
        monthlyAllowance: dashboard.profile.monthly_allowance,
        totalIncome: dashboard.summary.totalIncome,
        totalExpense: dashboard.summary.totalExpense,
        targetSavings: parsed.data.target_savings,
      });

      return {
        ok: true,
        data: {
          period: parsed.data.period,
          ...capacity,
        },
        step: {
          tool: toolName,
          label,
          status: "completed",
          detail: `Perhitungan kapasitas tabungan ${parsed.data.period}`,
        },
      };
    }

    // propose_budget
    const parsed = proposeBudgetArgsSchema.safeParse(rawArgs);
    if (!parsed.success) {
      return {
        ok: false,
        error: `Argumen propose_budget tidak valid: ${parsed.error.issues[0]?.message ?? "periksa kembali data proposal"}`,
        step: { tool: toolName, label, status: "error", detail: "Argumen proposal tidak valid." },
      };
    }

    const { period_start, period_end, summary, assumptions, items } = parsed.data;
    const supabase = await createServerSupabaseClient();

    const [{ data: cats, error: catError }, { data: existingBudgets, error: budgetError }] =
      await Promise.all([
        supabase
          .from("categories")
          .select("*")
          .eq("user_id", userId)
          .eq("type", "expense"),
        supabase
          .from("budgets")
          .select("category_id, limit_amount")
          .eq("user_id", userId)
          .eq("period_start", period_start)
          .eq("period_end", period_end),
      ]);

    if (catError || budgetError) {
      return {
        ok: false,
        error: "Gagal membaca kategori atau budget saat ini dari database.",
        step: { tool: toolName, label, status: "error", detail: "Gagal mengakses database." },
      };
    }

    const categoryMap = new Map<string, Category>(
      (cats ?? []).map((cat) => [cat.id, cat])
    );
    const currentBudgetMap = new Map<string, number>(
      (existingBudgets ?? []).map((b) => [b.category_id, Number(b.limit_amount)])
    );

    const proposalItems: BudgetProposalItem[] = [];
    for (const item of items) {
      const cat = categoryMap.get(item.category_id);
      if (!cat) {
        return {
          ok: false,
          error: `Kategori pengeluaran dengan ID ${item.category_id} tidak ditemukan pada akun pengguna.`,
          step: {
            tool: toolName,
            label,
            status: "error",
            detail: "Kategori tidak valid atau bukan milik pengguna.",
          },
        };
      }

      const currentLimitCents = toCents(currentBudgetMap.get(cat.id) ?? 0);
      const proposedLimitCents = toCents(item.proposed_limit);
      proposalItems.push({
        category_id: cat.id,
        category_name: cat.name,
        current_limit: fromCents(currentLimitCents),
        proposed_limit: fromCents(proposedLimitCents),
        difference: fromCents(proposedLimitCents - currentLimitCents),
        ...(item.reason ? { reason: item.reason } : {}),
      });
    }

    const payload: BudgetProposalPayload = {
      period_start,
      period_end,
      summary,
      ...(assumptions && assumptions.length > 0 ? { assumptions } : {}),
      items: proposalItems,
    };

    const { data: inserted, error: insertError } = await supabase
      .from("agent_actions")
      .insert({
        session_id: sessionId,
        user_id: userId,
        action_type: "propose_budget",
        payload: payload as unknown as Json,
        status: "pending",
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      return {
        ok: false,
        error: "Gagal menyimpan proposal budget ke database.",
        step: { tool: toolName, label, status: "error", detail: "Gagal menyimpan proposal." },
      };
    }

    const createdProposal: AgentAction = {
      id: inserted.id,
      session_id: inserted.session_id,
      user_id: inserted.user_id,
      action_type: "propose_budget",
      payload,
      status: inserted.status,
      execution_result: null,
      error_message: inserted.error_message,
      approved_at: inserted.approved_at,
      executed_at: inserted.executed_at,
      created_at: inserted.created_at,
      updated_at: inserted.updated_at,
    };

    return {
      ok: true,
      data: {
        action_id: createdProposal.id,
        status: "pending",
        note: "Proposal tersimpan sebagai pending dan belum mengubah budget. Pengguna wajib menekan tombol Setujui pada kartu proposal.",
        payload,
      },
      createdProposal,
      step: {
        tool: toolName,
        label,
        status: "completed",
        detail: `${proposalItems.length} kategori diusulkan (status: menunggu persetujuan)`,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Terjadi kesalahan saat menjalankan tool di server.",
      step: { tool: toolName, label, status: "error", detail: "Kesalahan server." },
    };
  }
}
