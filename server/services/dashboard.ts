import "server-only";

import {
  calculateBudgetUsage,
  calculateExpenseBreakdown,
  type BudgetOverviewSummary,
  type BudgetUsageItem,
  type CategoryExpenseBreakdownItem,
} from "@/lib/finance/budget-calculations";
import {
  summarizeTransactions,
  type TransactionSummary,
} from "@/lib/finance/transaction-summary";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMonthDateRange } from "@/lib/utils/date";
import type { Category } from "@/types/database";
import { ServiceError } from "@/server/services/errors";
import type { TransactionWithCategory } from "@/server/services/transactions";

export interface DashboardData {
  period: string;
  periodStart: string;
  periodEnd: string;
  profile: {
    full_name: string;
    monthly_allowance: number;
  };
  summary: TransactionSummary;
  budgets: {
    items: BudgetUsageItem[];
    summary: BudgetOverviewSummary;
  };
  expenseBreakdown: CategoryExpenseBreakdownItem[];
  recentTransactions: TransactionWithCategory[];
}

export async function getDashboardSummary(
  userId: string,
  monthValue: string,
  profileFallback?: { full_name: string; monthly_allowance: number }
): Promise<DashboardData> {
  const range = getMonthDateRange(monthValue);
  if (!range) {
    throw new ServiceError(400, "Format periode harus YYYY-MM yang valid.");
  }

  const supabase = await createServerSupabaseClient();

  const [
    { data: categoriesData, error: catError },
    { data: budgetsData, error: budgetError },
    { data: profileData, error: profileError },
  ] = await Promise.all([
    supabase.from("categories").select("*").eq("user_id", userId),
    supabase
      .from("budgets")
      .select("*")
      .eq("user_id", userId)
      .lte("period_start", range.endDate)
      .gte("period_end", range.startDate),
    profileFallback
      ? Promise.resolve({ data: null, error: null })
      : supabase
          .from("users")
          .select("full_name, monthly_allowance")
          .eq("id", userId)
          .maybeSingle(),
  ]);

  if (catError) {
    throw new ServiceError(500, "Gagal memuat kategori dashboard.");
  }
  if (budgetError) {
    throw new ServiceError(500, "Gagal memuat budget dashboard.");
  }
  if (profileError) {
    throw new ServiceError(500, "Gagal memuat profil dashboard.");
  }

  const categories = categoriesData ?? [];
  const budgets = budgetsData ?? [];

  let minDate = range.startDate;
  let maxDate = range.endDate;
  for (const budget of budgets) {
    if (budget.period_start < minDate) {
      minDate = budget.period_start;
    }
    if (budget.period_end > maxDate) {
      maxDate = budget.period_end;
    }
  }

  const { data: txData, error: txError } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .gte("transaction_date", minDate)
    .lte("transaction_date", maxDate)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (txError) {
    throw new ServiceError(500, "Gagal memuat transaksi dashboard.");
  }

  const allTransactions = (txData ?? []).map((tx) => ({
    ...tx,
    amount: Number(tx.amount),
  }));

  const periodTransactions = allTransactions.filter(
    (tx) =>
      tx.transaction_date >= range.startDate &&
      tx.transaction_date <= range.endDate
  );

  const categoryMap = new Map<string, Category>(
    categories.map((cat) => [cat.id, cat])
  );

  const summary = summarizeTransactions(periodTransactions);
  const budgetResult = calculateBudgetUsage(budgets, allTransactions, categories);
  const expenseBreakdown = calculateExpenseBreakdown(
    periodTransactions,
    categories
  );

  const recentTransactions: TransactionWithCategory[] = periodTransactions
    .slice(0, 5)
    .map((tx) => {
      const cat = categoryMap.get(tx.category_id);
      return {
        ...tx,
        category_name: cat?.name ?? "Tanpa Kategori",
        category_type: cat?.type ?? tx.type,
      };
    });

  const resolvedProfile = profileFallback ?? {
    full_name: profileData?.full_name ?? "",
    monthly_allowance: Number(profileData?.monthly_allowance ?? 0),
  };

  return {
    period: monthValue,
    periodStart: range.startDate,
    periodEnd: range.endDate,
    profile: resolvedProfile,
    summary,
    budgets: budgetResult,
    expenseBreakdown,
    recentTransactions,
  };
}
