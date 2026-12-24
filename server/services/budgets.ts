import "server-only";

import {
  calculateBudgetUsage,
  type BudgetOverviewSummary,
  type BudgetUsageItem,
} from "@/lib/finance/budget-calculations";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMonthDateRange } from "@/lib/utils/date";
import type {
  CreateBudgetInput,
  UpdateBudgetInput,
} from "@/lib/validations/budget";
import type { Budget, Category } from "@/types/database";
import { ServiceError } from "@/server/services/errors";

export interface BudgetListResult {
  items: BudgetUsageItem[];
  summary: BudgetOverviewSummary;
}

async function verifyOwnedExpenseCategory(
  userId: string,
  categoryId: string
): Promise<Category> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("id", categoryId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new ServiceError(500, "Gagal memvalidasi kategori budget.");
  }
  if (!data) {
    throw new ServiceError(400, "Kategori tidak ditemukan pada akun Anda.");
  }
  if (data.type !== "expense") {
    throw new ServiceError(
      400,
      "Budget hanya dapat dibuat untuk kategori pengeluaran."
    );
  }
  return data;
}

async function hydrateSingleBudget(
  userId: string,
  budget: Budget,
  category: Category
): Promise<BudgetUsageItem> {
  const supabase = await createServerSupabaseClient();
  const { data: txs, error } = await supabase
    .from("transactions")
    .select("category_id, amount, type, transaction_date")
    .eq("user_id", userId)
    .eq("type", "expense")
    .eq("category_id", budget.category_id)
    .gte("transaction_date", budget.period_start)
    .lte("transaction_date", budget.period_end);

  if (error) {
    throw new ServiceError(500, "Gagal menghitung pemakaian budget.");
  }

  const { items } = calculateBudgetUsage([budget], txs ?? [], [category]);
  return items[0];
}

export async function listUserBudgetsWithUsage(
  userId: string,
  monthValue?: string
): Promise<BudgetListResult> {
  const supabase = await createServerSupabaseClient();

  let range: { startDate: string; endDate: string } | null = null;
  if (monthValue) {
    range = getMonthDateRange(monthValue);
    if (!range) {
      throw new ServiceError(400, "Format periode harus YYYY-MM yang valid.");
    }
  }

  let budgetQuery = supabase
    .from("budgets")
    .select("*")
    .eq("user_id", userId)
    .order("period_start", { ascending: false });

  if (range) {
    budgetQuery = budgetQuery
      .lte("period_start", range.endDate)
      .gte("period_end", range.startDate);
  }

  const [{ data: budgets, error: budgetError }, { data: cats, error: catError }] =
    await Promise.all([
      budgetQuery,
      supabase.from("categories").select("id, name").eq("user_id", userId),
    ]);

  if (budgetError) {
    throw new ServiceError(500, "Gagal memuat daftar budget.");
  }
  if (catError) {
    throw new ServiceError(500, "Gagal memuat daftar kategori.");
  }

  const budgetRows = budgets ?? [];
  if (budgetRows.length === 0) {
    return calculateBudgetUsage([], [], cats ?? []);
  }

  let minStart = budgetRows[0].period_start;
  let maxEnd = budgetRows[0].period_end;
  for (const row of budgetRows) {
    if (row.period_start < minStart) {
      minStart = row.period_start;
    }
    if (row.period_end > maxEnd) {
      maxEnd = row.period_end;
    }
  }

  const { data: txs, error: txError } = await supabase
    .from("transactions")
    .select("category_id, amount, type, transaction_date")
    .eq("user_id", userId)
    .eq("type", "expense")
    .gte("transaction_date", minStart)
    .lte("transaction_date", maxEnd);

  if (txError) {
    throw new ServiceError(500, "Gagal memuat transaksi untuk menghitung budget.");
  }

  return calculateBudgetUsage(budgetRows, txs ?? [], cats ?? []);
}

export async function createUserBudget(
  userId: string,
  input: CreateBudgetInput
): Promise<BudgetUsageItem> {
  const category = await verifyOwnedExpenseCategory(userId, input.category_id);

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("budgets")
    .insert({
      user_id: userId,
      category_id: category.id,
      limit_amount: input.limit_amount,
      period_start: input.period_start,
      period_end: input.period_end,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new ServiceError(
        409,
        "Budget untuk kategori dan periode ini sudah ada. Ubah budget yang sudah ada untuk memperbarui batasnya."
      );
    }
    throw new ServiceError(500, "Gagal menyimpan budget baru.");
  }

  return hydrateSingleBudget(userId, data, category);
}

export async function updateUserBudget(
  userId: string,
  budgetId: string,
  input: UpdateBudgetInput
): Promise<BudgetUsageItem> {
  const supabase = await createServerSupabaseClient();

  const { data: existing, error: fetchError } = await supabase
    .from("budgets")
    .select("*")
    .eq("id", budgetId)
    .eq("user_id", userId)
    .maybeSingle();

  if (fetchError) {
    throw new ServiceError(500, "Gagal memeriksa budget.");
  }
  if (!existing) {
    throw new ServiceError(404, "Budget tidak ditemukan.");
  }

  const category = await verifyOwnedExpenseCategory(
    userId,
    existing.category_id
  );

  const { data, error } = await supabase
    .from("budgets")
    .update({
      limit_amount: input.limit_amount,
      period_start: input.period_start,
      period_end: input.period_end,
    })
    .eq("id", budgetId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new ServiceError(
        409,
        "Sudah ada budget lain untuk kategori dan periode yang sama."
      );
    }
    throw new ServiceError(500, "Gagal memperbarui budget.");
  }

  return hydrateSingleBudget(userId, data, category);
}

export async function deleteUserBudget(
  userId: string,
  budgetId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", budgetId)
    .eq("user_id", userId)
    .select("id");

  if (error) {
    throw new ServiceError(500, "Gagal menghapus budget.");
  }
  if (!data || data.length === 0) {
    throw new ServiceError(404, "Budget tidak ditemukan.");
  }
}
