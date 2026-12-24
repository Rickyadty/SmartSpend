import "server-only";

import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ProfileInput } from "@/lib/validations/profile";
import type { UserProfile } from "@/types/database";

function extractDefaultFullName(user: User): string {
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  return metaName;
}

export async function getOrCreateUserProfile(user: User): Promise<UserProfile> {
  const supabase = await createServerSupabaseClient();

  const { data: existing, error: selectError } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (selectError) {
    throw new Error(`Gagal memuat profil pengguna: ${selectError.message}`);
  }

  if (existing) {
    return {
      ...existing,
      monthly_allowance: Number(existing.monthly_allowance ?? 0),
    };
  }

  const defaultName = extractDefaultFullName(user);
  const { data: created, error: insertError } = await supabase
    .from("users")
    .upsert(
      {
        id: user.id,
        full_name: defaultName,
        monthly_allowance: 0,
        onboarding_completed: false,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (insertError) {
    throw new Error(`Gagal membuat profil pengguna: ${insertError.message}`);
  }

  await supabase.rpc("seed_default_categories_for_user", {
    p_user_id: user.id,
  });

  return {
    ...created,
    monthly_allowance: Number(created.monthly_allowance ?? 0),
  };
}

export async function updateUserProfile(
  userId: string,
  input: ProfileInput
): Promise<UserProfile> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("users")
    .upsert(
      {
        id: userId,
        full_name: input.full_name.trim(),
        monthly_allowance: input.monthly_allowance,
        onboarding_completed: true,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal menyimpan profil pengguna: ${error.message}`);
  }

  return {
    ...data,
    monthly_allowance: Number(data.monthly_allowance ?? 0),
  };
}
