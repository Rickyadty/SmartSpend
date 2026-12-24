import { describe, expect, it } from "vitest";
import {
  calculateBudgetUsage,
  calculateExpenseBreakdown,
  getBudgetStatus,
} from "@/lib/finance/budget-calculations";
import {
  createBudgetSchema,
  monthPeriodSchema,
  updateBudgetSchema,
} from "@/lib/validations/budget";

const CAT_FOOD = "11111111-1111-4111-8111-111111111111";
const CAT_TRANS = "22222222-2222-4222-8222-222222222222";
const CAT_FUN = "33333333-3333-4333-8333-333333333333";
const CAT_INCOME = "44444444-4444-4444-8444-444444444444";

const categories = [
  { id: CAT_FOOD, name: "Makan & Minum" },
  { id: CAT_TRANS, name: "Transportasi" },
  { id: CAT_FUN, name: "Hiburan" },
  { id: CAT_INCOME, name: "Uang Saku" },
];

describe("budget status thresholds", () => {
  it("classifies safe, warning (>=80%), and over (>100%) accurately", () => {
    expect(getBudgetStatus(0, 100000)).toBe("safe");
    expect(getBudgetStatus(79999, 100000)).toBe("safe");
    expect(getBudgetStatus(80000, 100000)).toBe("warning");
    expect(getBudgetStatus(100000, 100000)).toBe("warning");
    expect(getBudgetStatus(100001, 100000)).toBe("over");
  });
});

describe("calculateBudgetUsage", () => {
  it("calculates spent, remaining, percentage, status, and ignores income or out-of-period expenses", () => {
    const budgets = [
      {
        id: "b-food",
        category_id: CAT_FOOD,
        limit_amount: 500000,
        period_start: "2026-12-01",
        period_end: "2026-12-31",
      },
      {
        id: "b-trans",
        category_id: CAT_TRANS,
        limit_amount: 200000,
        period_start: "2026-12-01",
        period_end: "2026-12-31",
      },
      {
        id: "b-fun",
        category_id: CAT_FUN,
        limit_amount: 300000,
        period_start: "2026-12-01",
        period_end: "2026-12-31",
      },
    ];

    const transactions = [
      // Makan: 300.000,50 + 250.000,50 = 550.001 (over)
      { category_id: CAT_FOOD, amount: "300000.50", type: "expense" as const, transaction_date: "2026-12-05" },
      { category_id: CAT_FOOD, amount: 250000.5, type: "expense" as const, transaction_date: "2026-12-15" },
      // Di luar periode -> diabaikan
      { category_id: CAT_FOOD, amount: 100000, type: "expense" as const, transaction_date: "2026-11-30" },
      // Pemasukan -> diabaikan
      { category_id: CAT_FOOD, amount: 500000, type: "income" as const, transaction_date: "2026-12-10" },
      // Transportasi: 160.000 / 200.000 = 80% (warning)
      { category_id: CAT_TRANS, amount: 160000, type: "expense" as const, transaction_date: "2026-12-12" },
      // Hiburan: 90.000 / 300.000 = 30% (safe)
      { category_id: CAT_FUN, amount: 90000, type: "expense" as const, transaction_date: "2026-12-20" },
    ];

    const { items, summary } = calculateBudgetUsage(
      budgets,
      transactions,
      categories
    );

    // Diurutkan: over -> warning -> safe
    expect(items.map((i) => i.id)).toEqual(["b-food", "b-trans", "b-fun"]);

    expect(items[0]).toMatchObject({
      category_name: "Makan & Minum",
      spent_amount: 550001,
      remaining_amount: -50001,
      usage_percentage: 110,
      status: "over",
    });

    expect(items[1]).toMatchObject({
      category_name: "Transportasi",
      spent_amount: 160000,
      remaining_amount: 40000,
      usage_percentage: 80,
      status: "warning",
    });

    expect(items[2]).toMatchObject({
      category_name: "Hiburan",
      spent_amount: 90000,
      remaining_amount: 210000,
      usage_percentage: 30,
      status: "safe",
    });

    expect(summary).toEqual({
      totalLimit: 1000000,
      totalSpent: 800001,
      totalRemaining: 199999,
      overallUsagePercentage: 80,
      safeCount: 1,
      warningCount: 1,
      overCount: 1,
    });
  });
});

describe("calculateExpenseBreakdown", () => {
  it("groups expenses descending by total and ignores income", () => {
    const breakdown = calculateExpenseBreakdown(
      [
        { category_id: CAT_INCOME, amount: 2500000, type: "income" },
        { category_id: CAT_TRANS, amount: 100000, type: "expense" },
        { category_id: CAT_FOOD, amount: 200000, type: "expense" },
        { category_id: CAT_FOOD, amount: 100000, type: "expense" },
      ],
      categories
    );

    expect(breakdown).toEqual([
      {
        category_id: CAT_FOOD,
        category_name: "Makan & Minum",
        total_amount: 300000,
        percentage: 75,
        transaction_count: 2,
      },
      {
        category_id: CAT_TRANS,
        category_name: "Transportasi",
        total_amount: 100000,
        percentage: 25,
        transaction_count: 1,
      },
    ]);
  });
});

describe("budget validation schemas", () => {
  it("validates createBudgetSchema, updateBudgetSchema, and monthPeriodSchema", () => {
    expect(
      createBudgetSchema.safeParse({
        category_id: CAT_FOOD,
        limit_amount: 600000,
        period_start: "2026-12-01",
        period_end: "2026-12-31",
      }).success
    ).toBe(true);

    expect(
      createBudgetSchema.safeParse({
        category_id: CAT_FOOD,
        limit_amount: 0,
        period_start: "2026-12-01",
        period_end: "2026-12-31",
      }).success
    ).toBe(false);

    expect(
      updateBudgetSchema.safeParse({
        limit_amount: 500000,
        period_start: "2026-12-20",
        period_end: "2026-12-10",
      }).success
    ).toBe(false);

    expect(monthPeriodSchema.safeParse("2026-12").success).toBe(true);
    expect(monthPeriodSchema.safeParse("2026-13").success).toBe(false);
  });
});
