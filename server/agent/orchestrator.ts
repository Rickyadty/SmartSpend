import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentMonthValue, getTodayIsoDate } from "@/lib/utils/date";
import type { AgentAction } from "@/types/database";
import {
  AiUnavailableError,
  createGeminiProvider,
  type GeminiContent,
  type LlmProvider,
} from "@/server/agent/gemini-client";
import { buildSystemInstruction } from "@/server/agent/prompts";
import {
  executeAllowlistedTool,
  type AgentStepLog,
  type ToolExecutionResult,
} from "@/server/agent/tools";
import { ServiceError } from "@/server/services/errors";

export const AI_UNAVAILABLE_MESSAGE =
  "AI sedang tidak tersedia. Pencatatan dan budget tetap bisa dipakai.";

export const MAX_TOOL_ITERATIONS = 6;

export interface AgentLoopResult {
  responseText: string;
  steps: AgentStepLog[];
  proposals: AgentAction[];
}

export type ToolExecutor = (params: {
  toolName: string;
  rawArgs: unknown;
  userId: string;
  sessionId: string;
}) => Promise<ToolExecutionResult>;

export async function runAgentLoop(params: {
  instruction: string;
  userId: string;
  sessionId: string;
  provider: LlmProvider;
  executeTool: ToolExecutor;
  todayIso: string;
  currentMonth: string;
}): Promise<AgentLoopResult> {
  const {
    instruction,
    userId,
    sessionId,
    provider,
    executeTool,
    todayIso,
    currentMonth,
  } = params;

  const systemInstruction = buildSystemInstruction(todayIso, currentMonth);
  const contents: GeminiContent[] = [
    { role: "user", parts: [{ text: instruction }] },
  ];

  const steps: AgentStepLog[] = [];
  const proposals: AgentAction[] = [];

  for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration += 1) {
    const turn = await provider.generateTurn({
      systemInstruction,
      contents,
    });

    if (turn.functionCalls.length === 0) {
      return {
        responseText:
          turn.text ||
          (proposals.length > 0
            ? "Proposal budget sudah disusun dan menunggu persetujuan Anda pada kartu di bawah."
            : "Tidak ada informasi tambahan yang bisa ditampilkan."),
        steps,
        proposals,
      };
    }

    // Simpan content asli dari model agar field internal (mis. thoughtSignature) tetap terjaga.
    contents.push(turn.rawModelContent);

    const responseParts: GeminiContent["parts"] = [];
    for (const call of turn.functionCalls) {
      const toolResult = await executeTool({
        toolName: call.name,
        rawArgs: call.args,
        userId,
        sessionId,
      });

      steps.push(toolResult.step);
      if (toolResult.createdProposal) {
        proposals.push(toolResult.createdProposal);
      }

      responseParts.push({
        functionResponse: {
          ...(call.id ? { id: call.id } : {}),
          name: call.name,
          response: toolResult.ok
            ? (toolResult.data ?? { ok: true })
            : { error: toolResult.error ?? "Tool gagal dijalankan." },
        },
      });
    }

    contents.push({
      role: "user",
      parts: responseParts,
    });
  }

  return {
    responseText:
      proposals.length > 0
        ? "Saya telah menyiapkan proposal budget berdasarkan data Anda. Silakan tinjau kartu proposal dan tekan Setujui jika sudah sesuai."
        : "Batas langkah analisis tercapai. Silakan perjelas permintaan Anda atau coba pertanyaan yang lebih ringkas.",
    steps,
    proposals,
  };
}

export async function runAgentWorkflow(
  userId: string,
  instruction: string
): Promise<{
  sessionId: string;
  response: string;
  steps: AgentStepLog[];
  proposals: AgentAction[];
}> {
  const supabase = await createServerSupabaseClient();

  let provider: LlmProvider;
  try {
    provider = createGeminiProvider();
  } catch {
    throw new ServiceError(503, AI_UNAVAILABLE_MESSAGE, "AI_UNAVAILABLE");
  }

  const { data: session, error: sessionError } = await supabase
    .from("agent_sessions")
    .insert({
      user_id: userId,
      user_instruction: instruction.trim(),
      status: "running",
    })
    .select("id")
    .single();

  if (sessionError || !session) {
    throw new ServiceError(500, "Gagal memulai sesi SmartSpend AI.");
  }

  try {
    const result = await runAgentLoop({
      instruction: instruction.trim(),
      userId,
      sessionId: session.id,
      provider,
      executeTool: executeAllowlistedTool,
      todayIso: getTodayIsoDate(),
      currentMonth: getCurrentMonthValue(),
    });

    await supabase
      .from("agent_sessions")
      .update({
        status: "completed",
        assistant_response: result.responseText,
      })
      .eq("id", session.id)
      .eq("user_id", userId);

    return {
      sessionId: session.id,
      response: result.responseText,
      steps: result.steps,
      proposals: result.proposals,
    };
  } catch (error) {
    await supabase
      .from("agent_sessions")
      .update({
        status: "failed",
        assistant_response:
          error instanceof AiUnavailableError
            ? AI_UNAVAILABLE_MESSAGE
            : "Terjadi kegagalan saat memproses permintaan.",
      })
      .eq("id", session.id)
      .eq("user_id", userId);

    throw new ServiceError(503, AI_UNAVAILABLE_MESSAGE, "AI_UNAVAILABLE");
  }
}
