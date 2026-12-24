import { fromCents, toCents } from "@/lib/utils/currency";
import type { Budget, Category, Transaction } from "@/types/database";

export type BudgetStatus = "safe" | "warning" | "over";

export interface BudgetUsageItem {
  id: string;
  category_id: string;
  category_name: string;
  limit_amount: number;
  spent_amount: number;
  remaining_amount: number;
  usage_percentage: number;
  status: BudgetStatus;
  period_start: string;
  period_end: string;
}

export interface BudgetOverviewSummary {
  totalLimit: number;
  totalSpent: number;
  totalRemaining: number;
  overallUsagePercentage: number;
  safeCount: number;
  warningCount: number;
  overCount: number;
}

export interface CategoryExpenseBreakdownItem {
  category_id: string;
  category_name: string;
  total_amount: number;
  percentage: number;
  transaction_count: number;
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Menentukan status budget berdasarkan rasio pemakaian dalam integer sen.
 * Aman (< 80%), Hampir habis (>= 80% dan <= 100%), Terlewat (> 100%).
 */
export function getBudgetStatus(
  spentCents: number,
  limitCents: number
): BudgetStatus {
  if (spentCents > limitCents) {
    return "over";
  }
  if (limitCents > 0 && spentCents * 100 >= limitCents * 80) {
    return "warning";
  }
  return "safe";
}

const STATUS_ORDER: Record<BudgetStatus, number> = {
  over: 0,
  warning: 1,
  safe: 2,
};

/**
 * Menghitung pemakaian, sisa, persentase, dan status tiap budget secara
 * deterministik menggunakan integer sen.
 */
export function calculateBudgetUsage(
  budgets: ReadonlyArray<
    Omit<
      Pick<
        Budget,
        "id" | "category_id" | "limit_amount" | "period_start" | "period_end"
      >,
      "limit_amount"
    > & { limit_amount: number | string }
  >,
  transactions: ReadonlyArray<
    Omit<
      Pick<Transaction, "category_id" | "amount" | "type" | "transaction_date">,
      "amount"
    > & { amount: number | string }
  >,
  categories: ReadonlyArray<Pick<Category, "id" | "name">>
): { items: BudgetUsageItem[]; summary: BudgetOverviewSummary } {
  const categoryNameMap = new Map<string, string>(
    categories.map((cat) => [cat.id, cat.name])
  );

  let totalLimitCents = 0;
  let totalSpentCents = 0;
  let safeCount = 0;
  let warningCount = 0;
  let overCount = 0;

  const items: BudgetUsageItem[] = budgets.map((budget) => {
    const limitCents = Math.abs(toCents(budget.limit_amount));
    let spentCents = 0;

    for (const tx of transactions) {
      if (tx.type !== "expense") {
        continue;
      }
      if (tx.category_id !== budget.category_id) {
        continue;
      }
      if (
        tx.transaction_date < budget.period_start ||
        tx.transaction_date > budget.period_end
      ) {
        continue;
      }
      spentCents += Math.abs(toCents(tx.amount));
    }

    const remainingCents = limitCents - spentCents;
    const usagePercentage =
      limitCents > 0 ? roundOneDecimal((spentCents * 100) / limitCents) : 0;
    const status = getBudgetStatus(spentCents, limitCents);

    totalLimitCents += limitCents;
    totalSpentCents += spentCents;
    if (status === "safe") {
      safeCount += 1;
    } else if (status === "warning") {
      warningCount += 1;
    } else {
      overCount += 1;
    }

    return {
      id: budget.id,
      category_id: budget.category_id,
      category_name: categoryNameMap.get(budget.category_id) ?? "Tanpa Kategori",
      limit_amount: fromCents(limitCents),
      spent_amount: fromCents(spentCents),
      remaining_amount: fromCents(remainingCents),
      usage_percentage: usagePercentage,
      status,
      period_start: budget.period_start,
      period_end: budget.period_end,
    };
  });

  items.sort((a, b) => {
    const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (statusDiff !== 0) {
      return statusDiff;
    }
    const pctDiff = b.usage_percentage - a.usage_percentage;
    if (pctDiff !== 0) {
      return pctDiff;
    }
    return a.category_name.localeCompare(b.category_name, "id");
  });

  const overallUsagePercentage =
    totalLimitCents > 0
      ? roundOneDecimal((totalSpentCents * 100) / totalLimitCents)
      : 0;

  return {
    items,
    summary: {
      totalLimit: fromCents(totalLimitCents),
      totalSpent: fromCents(totalSpentCents),
      totalRemaining: fromCents(totalLimitCents - totalSpentCents),
      overallUsagePercentage,
      safeCount,
      warningCount,
      overCount,
    },
  };
}

/**
 * Menghitung distribusi pengeluaran per kategori secara deterministik.
 * Hanya transaksi bertipe `expense` yang diikutsertakan.
 */
export function calculateExpenseBreakdown(
  transactions: ReadonlyArray<
    Omit<Pick<Transaction, "category_id" | "amount" | "type">, "amount"> & {
      amount: number | string;
    }
  >,
  categories: ReadonlyArray<Pick<Category, "id" | "name">>
): CategoryExpenseBreakdownItem[] {
  const categoryNameMap = new Map<string, string>(
    categories.map((cat) => [cat.id, cat.name])
  );

  const grouped = new Map<string, { cents: number; count: number }>();
  let totalExpenseCents = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") {
      continue;
    }
    const cents = Math.abs(toCents(tx.amount));
    totalExpenseCents += cents;
    const prev = grouped.get(tx.category_id) ?? { cents: 0, count: 0 };
    grouped.set(tx.category_id, {
      cents: prev.cents + cents,
      count: prev.count + 1,
    });
  }

  const items: CategoryExpenseBreakdownItem[] = [];
  for (const [categoryId, agg] of grouped.entries()) {
    const percentage =
      totalExpenseCents > 0
        ? roundOneDecimal((agg.cents * 100) / totalExpenseCents)
        : 0;
    items.push({
      category_id: categoryId,
      category_name: categoryNameMap.get(categoryId) ?? "Tanpa Kategori",
      total_amount: fromCents(agg.cents),
      percentage,
      transaction_count: agg.count,
    });
  }

  items.sort((a, b) => {
    const diff = b.total_amount - a.total_amount;
    if (diff !== 0) {
      return diff;
    }
    return a.category_name.localeCompare(b.category_name, "id");
  });

  return items;
}
