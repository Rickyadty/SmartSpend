import "server-only";

import {
  summarizeTransactions,
  type TransactionSummary,
} from "@/lib/finance/transaction-summary";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  TransactionFilterInput,
  TransactionInput,
} from "@/lib/validations/transaction";
import type { Category, Transaction, TransactionType } from "@/types/database";
import { ServiceError } from "@/server/services/errors";

export type TransactionWithCategory = Transaction & {
  category_name: string;
  category_type: TransactionType;
};

export interface TransactionListResult {
  transactions: TransactionWithCategory[];
  summary: TransactionSummary;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[%_\\]/g, "\\$&");
}

function attachCategory(
  row: Transaction,
  categoryMap: Map<string, Category>
): TransactionWithCategory {
  const category = categoryMap.get(row.category_id);
  return {
    ...row,
    amount: Number(row.amount),
    category_name: category?.name ?? "Tanpa Kategori",
    category_type: category?.type ?? row.type,
  };
}

async function verifyOwnedCategory(
  userId: string,
  categoryId: string,
  expectedType: TransactionType
): Promise<Category> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("id", categoryId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new ServiceError(500, "Gagal memvalidasi kategori.");
  }

  if (!data) {
    throw new ServiceError(400, "Kategori tidak ditemukan pada akun Anda.");
  }

  if (data.type !== expectedType) {
    throw new ServiceError(
      400,
      "Jenis kategori tidak sesuai dengan jenis transaksi yang dipilih."
    );
  }

  return data;
}

export async function listUserTransactions(
  userId: string,
  filter?: TransactionFilterInput
): Promise<TransactionListResult> {
  const supabase = await createServerSupabaseClient();

  if (
    filter?.startDate &&
    filter?.endDate &&
    filter.endDate < filter.startDate
  ) {
    throw new ServiceError(
      400,
      "Tanggal akhir tidak boleh lebih awal dari tanggal mulai."
    );
  }

  const limit = filter?.limit ?? 200;

  let query = supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (filter?.type) {
    query = query.eq("type", filter.type);
  }
  if (filter?.categoryId) {
    query = query.eq("category_id", filter.categoryId);
  }
  if (filter?.startDate) {
    query = query.gte("transaction_date", filter.startDate);
  }
  if (filter?.endDate) {
    query = query.lte("transaction_date", filter.endDate);
  }
  if (filter?.q) {
    query = query.ilike("description", `%${escapeLikePattern(filter.q)}%`);
  }

  const [{ data: rows, error: txError }, { data: cats, error: catError }] =
    await Promise.all([
      query,
      supabase.from("categories").select("*").eq("user_id", userId),
    ]);

  if (txError) {
    throw new ServiceError(500, "Gagal memuat daftar transaksi.");
  }
  if (catError) {
    throw new ServiceError(500, "Gagal memuat data kategori transaksi.");
  }

  const categoryMap = new Map<string, Category>(
    (cats ?? []).map((cat) => [cat.id, cat])
  );

  const transactions = (rows ?? []).map((row) =>
    attachCategory(row, categoryMap)
  );
  const summary = summarizeTransactions(transactions);

  return { transactions, summary };
}

export async function createUserTransaction(
  userId: string,
  input: TransactionInput
): Promise<TransactionWithCategory> {
  const category = await verifyOwnedCategory(
    userId,
    input.category_id,
    input.type
  );

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: userId,
      category_id: category.id,
      amount: input.amount,
      type: input.type,
      description: input.description.trim(),
      transaction_date: input.transaction_date,
    })
    .select("*")
    .single();

  if (error) {
    throw new ServiceError(500, "Gagal menyimpan transaksi baru.");
  }

  return {
    ...data,
    amount: Number(data.amount),
    category_name: category.name,
    category_type: category.type,
  };
}

export async function updateUserTransaction(
  userId: string,
  transactionId: string,
  input: TransactionInput
): Promise<TransactionWithCategory> {
  const supabase = await createServerSupabaseClient();

  const { data: existing, error: fetchError } = await supabase
    .from("transactions")
    .select("id")
    .eq("id", transactionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (fetchError) {
    throw new ServiceError(500, "Gagal memeriksa transaksi.");
  }
  if (!existing) {
    throw new ServiceError(404, "Transaksi tidak ditemukan.");
  }

  const category = await verifyOwnedCategory(
    userId,
    input.category_id,
    input.type
  );

  const { data, error } = await supabase
    .from("transactions")
    .update({
      category_id: category.id,
      amount: input.amount,
      type: input.type,
      description: input.description.trim(),
      transaction_date: input.transaction_date,
    })
    .eq("id", transactionId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) {
    throw new ServiceError(500, "Gagal memperbarui transaksi.");
  }

  return {
    ...data,
    amount: Number(data.amount),
    category_name: category.name,
    category_type: category.type,
  };
}

export async function deleteUserTransaction(
  userId: string,
  transactionId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", transactionId)
    .eq("user_id", userId)
    .select("id");

  if (error) {
    throw new ServiceError(500, "Gagal menghapus transaksi.");
  }

  if (!data || data.length === 0) {
    throw new ServiceError(404, "Transaksi tidak ditemukan.");
  }
}
