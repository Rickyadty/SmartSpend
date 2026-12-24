import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { CategoryInput } from "@/lib/validations/transaction";
import type { Category, TransactionType } from "@/types/database";
import { ServiceError } from "@/server/services/errors";

export async function listUserCategories(
  userId: string,
  type?: TransactionType
): Promise<Category[]> {
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
    .order("type", { ascending: true })
    .order("is_default", { ascending: false })
    .order("name", { ascending: true });

  if (type) {
    query = query.eq("type", type);
  }

  const { data, error } = await query;
  if (error) {
    throw new ServiceError(500, "Gagal memuat daftar kategori.");
  }

  if (!type && (!data || data.length === 0)) {
    await supabase.rpc("seed_default_categories_for_user", {
      p_user_id: userId,
    });
    const { data: reseeded, error: reseedError } = await supabase
      .from("categories")
      .select("*")
      .eq("user_id", userId)
      .order("type", { ascending: true })
      .order("is_default", { ascending: false })
      .order("name", { ascending: true });

    if (reseedError) {
      throw new ServiceError(500, "Gagal memuat kategori default.");
    }
    return reseeded ?? [];
  }

  return data ?? [];
}

export async function createUserCategory(
  userId: string,
  input: CategoryInput
): Promise<Category> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      type: input.type,
      is_default: false,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new ServiceError(
        409,
        "Kategori dengan nama tersebut sudah ada untuk jenis ini."
      );
    }
    throw new ServiceError(500, "Gagal menambahkan kategori baru.");
  }

  return data;
}

export async function deleteUserCategory(
  userId: string,
  categoryId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .eq("user_id", userId)
    .select("id");

  if (error) {
    if (error.code === "23503") {
      throw new ServiceError(
        409,
        "Kategori masih dipakai pada transaksi atau budget sehingga tidak bisa dihapus."
      );
    }
    throw new ServiceError(500, "Gagal menghapus kategori.");
  }

  if (!data || data.length === 0) {
    throw new ServiceError(404, "Kategori tidak ditemukan.");
  }
}
