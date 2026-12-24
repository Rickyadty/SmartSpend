import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { AgentAction } from "@/types/database";
import {
  AiUnavailableError,
  type LlmProvider,
} from "@/server/agent/gemini-client";
import {
  MAX_TOOL_ITERATIONS,
  runAgentLoop,
} from "@/server/agent/orchestrator";
import { executeAllowlistedTool } from "@/server/agent/tools";

const mockProposal: AgentAction = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  session_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  user_id: "user-1",
  action_type: "propose_budget",
  payload: {
    period_start: "2027-01-01",
    period_end: "2027-01-31",
    summary: "Menghemat pengeluaran makan sebesar Rp100.000.",
    items: [
      {
        category_id: "11111111-1111-4111-8111-111111111111",
        category_name: "Makan & Minum",
        current_limit: 600000,
        proposed_limit: 500000,
        difference: -100000,
      },
    ],
  },
  status: "pending",
  execution_result: null,
  error_message: null,
  approved_at: null,
  executed_at: null,
  created_at: "2026-12-24T12:00:00Z",
  updated_at: "2026-12-24T12:00:00Z",
};

describe("runAgentLoop", () => {
  it("completes multi-step tool decomposition and returns grounded proposal", async () => {
    const generateTurn = vi
      .fn<LlmProvider["generateTurn"]>()
      .mockResolvedValueOnce({
        text: "",
        functionCalls: [
          {
            name: "analyze_expenses",
            args: { period: "2026-12" },
          },
        ],
        rawModelContent: {
          role: "model",
          parts: [
            {
              functionCall: {
                name: "analyze_expenses",
                args: { period: "2026-12" },
              },
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        text: "",
        functionCalls: [
          {
            name: "propose_budget",
            args: {
              period_start: "2027-01-01",
              period_end: "2027-01-31",
              summary: "Menghemat pengeluaran makan sebesar Rp100.000.",
              items: [
                {
                  category_id: "11111111-1111-4111-8111-111111111111",
                  proposed_limit: 500000,
                },
              ],
            },
          },
        ],
        rawModelContent: {
          role: "model",
          parts: [
            {
              functionCall: {
                name: "propose_budget",
                args: {},
              },
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        text: "Proposal budget bulan Januari 2027 sudah disiapkan. Silakan tekan Setujui untuk menerapkan.",
        functionCalls: [],
        rawModelContent: {
          role: "model",
          parts: [{ text: "done" }],
        },
      });

    const executeTool = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        data: { totalExpense: 600000 },
        step: {
          tool: "analyze_expenses",
          label: "Menganalisis pengeluaran",
          status: "completed" as const,
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { action_id: mockProposal.id, status: "pending" },
        createdProposal: mockProposal,
        step: {
          tool: "propose_budget",
          label: "Menyusun proposal budget",
          status: "completed" as const,
        },
      });

    const result = await runAgentLoop({
      instruction: "Analisis pengeluaran bulan ini dan buat proposal bulan depan",
      userId: "user-1",
      sessionId: mockProposal.session_id,
      provider: { generateTurn },
      executeTool,
      todayIso: "2026-12-24",
      currentMonth: "2026-12",
    });

    expect(generateTurn).toHaveBeenCalledTimes(3);
    expect(executeTool).toHaveBeenCalledTimes(2);
    expect(result.steps).toHaveLength(2);
    expect(result.proposals).toEqual([mockProposal]);
    expect(result.responseText).toContain("Setujui");
  });

  it("stops safely when MAX_TOOL_ITERATIONS is reached", async () => {
    const generateTurn = vi.fn<LlmProvider["generateTurn"]>().mockResolvedValue({
      text: "",
      functionCalls: [{ name: "get_budget_summary", args: { period: "2026-12" } }],
      rawModelContent: {
        role: "model",
        parts: [
          {
            functionCall: {
              name: "get_budget_summary",
              args: { period: "2026-12" },
            },
          },
        ],
      },
    });

    const executeTool = vi.fn().mockResolvedValue({
      ok: true,
      data: {},
      step: {
        tool: "get_budget_summary",
        label: "Membaca ringkasan budget",
        status: "completed" as const,
      },
    });

    const result = await runAgentLoop({
      instruction: "Loop test",
      userId: "user-1",
      sessionId: "s-1",
      provider: { generateTurn },
      executeTool,
      todayIso: "2026-12-24",
      currentMonth: "2026-12",
    });

    expect(generateTurn).toHaveBeenCalledTimes(MAX_TOOL_ITERATIONS);
    expect(executeTool).toHaveBeenCalledTimes(MAX_TOOL_ITERATIONS);
    expect(result.responseText).toContain("Batas langkah analisis tercapai");
  });

  it("preserves functionCall.id on functionResponse parts for Gemini 3.5", async () => {
    let capturedContents: unknown[] = [];
    const generateTurn = vi
      .fn<LlmProvider["generateTurn"]>()
      .mockImplementationOnce(async () => ({
        text: "",
        functionCalls: [
          {
            id: "call_123",
            name: "analyze_expenses",
            args: { period: "2026-12" },
          },
        ],
        rawModelContent: {
          role: "model",
          parts: [
            {
              functionCall: {
                id: "call_123",
                name: "analyze_expenses",
                args: { period: "2026-12" },
              },
              thoughtSignature: "sig_abc",
            },
          ],
        },
      }))
      .mockImplementationOnce(async ({ contents }) => {
        capturedContents = contents;
        return {
          text: "Analisis selesai.",
          functionCalls: [],
          rawModelContent: { role: "model", parts: [{ text: "Analisis selesai." }] },
        };
      });

    const executeTool = vi.fn().mockResolvedValueOnce({
      ok: true,
      data: { totalExpense: 100000 },
      step: {
        tool: "analyze_expenses",
        label: "Menganalisis pengeluaran",
        status: "completed" as const,
      },
    });

    await runAgentLoop({
      instruction: "Analisis bulan ini",
      userId: "user-1",
      sessionId: "s-1",
      provider: { generateTurn },
      executeTool,
      todayIso: "2026-12-24",
      currentMonth: "2026-12",
    });

    const toolResponseTurn = capturedContents[2] as {
      role: string;
      parts: Array<{ functionResponse?: { id?: string; name: string } }>;
    };
    expect(toolResponseTurn.role).toBe("user");
    expect(toolResponseTurn.parts[0]?.functionResponse?.id).toBe("call_123");
    expect(toolResponseTurn.parts[0]?.functionResponse?.name).toBe(
      "analyze_expenses"
    );
  });

  it("propagates AiUnavailableError cleanly", async () => {
    const generateTurn = vi
      .fn<LlmProvider["generateTurn"]>()
      .mockRejectedValue(new AiUnavailableError("Provider down"));

    await expect(
      runAgentLoop({
        instruction: "Halo",
        userId: "user-1",
        sessionId: "s-1",
        provider: { generateTurn },
        executeTool: vi.fn(),
        todayIso: "2026-12-24",
        currentMonth: "2026-12",
      })
    ).rejects.toThrow(AiUnavailableError);
  });
});

describe("executeAllowlistedTool guardrails", () => {
  it("rejects unknown tools outside the allowlist", async () => {
    const res = await executeAllowlistedTool({
      toolName: "run_sql",
      rawArgs: { query: "SELECT * FROM users" },
      userId: "user-1",
      sessionId: "s-1",
    });

    expect(res.ok).toBe(false);
    expect(res.step.status).toBe("blocked");
  });

  it("blocks direct apply_budget execution from the model", async () => {
    const res = await executeAllowlistedTool({
      toolName: "apply_budget",
      rawArgs: { action_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" },
      userId: "user-1",
      sessionId: "s-1",
    });

    expect(res.ok).toBe(false);
    expect(res.step.status).toBe("blocked");
    expect(res.error).toContain("Setujui");
  });

  it("rejects malformed tool arguments before hitting the database", async () => {
    const res = await executeAllowlistedTool({
      toolName: "get_transactions",
      rawArgs: { start_date: "2026-12-20", end_date: "2026-12-01" },
      userId: "user-1",
      sessionId: "s-1",
    });

    expect(res.ok).toBe(false);
    expect(res.step.status).toBe("error");
  });
});
