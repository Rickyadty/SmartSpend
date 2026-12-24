import { describe, expect, it } from "vitest";
import {
  getTransactionsArgsSchema,
  proposeBudgetArgsSchema,
} from "@/lib/agent/schemas";
import {
  canTransitionActionStatus,
  isProposalStale,
} from "@/lib/agent/state-machine";
import { calculateSavingsCapacity } from "@/lib/finance/savings-calculations";
import type { BudgetProposalPayload } from "@/types/database";

const CAT_FOOD = "11111111-1111-4111-8111-111111111111";
const CAT_TRANS = "22222222-2222-4222-8222-222222222222";

describe("calculateSavingsCapacity", () => {
  it("uses recorded income when available and computes conservative 70% safe savings", () => {
    const result = calculateSavingsCapacity({
      monthlyAllowance: 2000000,
      totalIncome: 3000000,
      totalExpense: 2000000,
      targetSavings: 500000,
    });

    expect(result.incomeSource).toBe("recorded_income");
    expect(result.effectiveIncome).toBe(3000000);
    expect(result.projectedSurplus).toBe(1000000);
    expect(result.recommendedSafeSavings).toBe(700000);
    expect(result.isTargetFeasible).toBe(true);
    expect(result.gapToTarget).toBe(0);
  });

  it("falls back to monthlyAllowance when no income recorded and flags infeasible target", () => {
    const result = calculateSavingsCapacity({
      monthlyAllowance: 2000000,
      totalIncome: 0,
      totalExpense: 1500000,
      targetSavings: 600000,
    });

    expect(result.incomeSource).toBe("monthly_allowance");
    expect(result.projectedSurplus).toBe(500000);
    expect(result.recommendedSafeSavings).toBe(350000);
    expect(result.isTargetFeasible).toBe(false);
    expect(result.gapToTarget).toBe(250000);
  });
});

describe("approval state machine", () => {
  it("enforces valid transitions and blocks terminal or skipped transitions", () => {
    expect(canTransitionActionStatus("pending", "approved")).toBe(true);
    expect(canTransitionActionStatus("pending", "rejected")).toBe(true);
    expect(canTransitionActionStatus("pending", "cancelled")).toBe(true);
    expect(canTransitionActionStatus("approved", "executed")).toBe(true);
    expect(canTransitionActionStatus("approved", "failed")).toBe(true);
    expect(canTransitionActionStatus("failed", "approved")).toBe(true);

    // Forbidden transitions
    expect(canTransitionActionStatus("pending", "executed")).toBe(false);
    expect(canTransitionActionStatus("rejected", "approved")).toBe(false);
    expect(canTransitionActionStatus("executed", "approved")).toBe(false);
    expect(canTransitionActionStatus("executed", "rejected")).toBe(false);
  });
});

describe("isProposalStale", () => {
  const basePayload: BudgetProposalPayload = {
    period_start: "2027-01-01",
    period_end: "2027-01-31",
    summary: "Penyesuaian budget makan bulan depan.",
    items: [
      {
        category_id: CAT_FOOD,
        category_name: "Makan & Minum",
        current_limit: 500000,
        proposed_limit: 450000,
        difference: -50000,
      },
    ],
  };

  const now = Date.parse("2026-12-24T12:00:00Z");

  it("returns fresh when unchanged, valid, and recent", () => {
    const result = isProposalStale({
      payload: basePayload,
      createdAt: "2026-12-23T12:00:00Z",
      currentBudgetsByCategory: new Map([[CAT_FOOD, 500000]]),
      validExpenseCategoryIds: new Set([CAT_FOOD]),
      now,
    });
    expect(result.stale).toBe(false);
  });

  it("flags stale when age exceeds 7 days, category removed, or DB budget changed", () => {
    expect(
      isProposalStale({
        payload: basePayload,
        createdAt: "2026-12-10T12:00:00Z",
        currentBudgetsByCategory: new Map([[CAT_FOOD, 500000]]),
        validExpenseCategoryIds: new Set([CAT_FOOD]),
        now,
      }).stale
    ).toBe(true);

    expect(
      isProposalStale({
        payload: basePayload,
        createdAt: "2026-12-24T10:00:00Z",
        currentBudgetsByCategory: new Map([[CAT_FOOD, 500000]]),
        validExpenseCategoryIds: new Set([CAT_TRANS]),
        now,
      }).stale
    ).toBe(true);

    expect(
      isProposalStale({
        payload: basePayload,
        createdAt: "2026-12-24T10:00:00Z",
        currentBudgetsByCategory: new Map([[CAT_FOOD, 600000]]),
        validExpenseCategoryIds: new Set([CAT_FOOD]),
        now,
      }).stale
    ).toBe(true);
  });
});

describe("agent tool Zod schemas", () => {
  it("rejects excessive date range and unexpected user_id injection", () => {
    expect(
      getTransactionsArgsSchema.safeParse({
        start_date: "2025-01-01",
        end_date: "2026-12-31",
      }).success
    ).toBe(false);

    expect(
      getTransactionsArgsSchema.safeParse({
        start_date: "2026-12-01",
        end_date: "2026-12-31",
        user_id: "attacker-id",
      }).success
    ).toBe(false);
  });

  it("rejects duplicate categories or non-positive limits in propose_budget", () => {
    expect(
      proposeBudgetArgsSchema.safeParse({
        period_start: "2027-01-01",
        period_end: "2027-01-31",
        summary: "Rencana hemat makan",
        items: [
          { category_id: CAT_FOOD, proposed_limit: 400000 },
          { category_id: CAT_FOOD, proposed_limit: 350000 },
        ],
      }).success
    ).toBe(false);

    expect(
      proposeBudgetArgsSchema.safeParse({
        period_start: "2027-01-01",
        period_end: "2027-01-31",
        summary: "Rencana hemat makan",
        items: [{ category_id: CAT_FOOD, proposed_limit: 0 }],
      }).success
    ).toBe(false);
  });
});
