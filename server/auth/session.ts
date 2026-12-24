import "server-only";

import type { User } from "@supabase/supabase-js";
import { io } from "next/cache";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getAuthenticatedUser(): Promise<User | null> {
  await io();

  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

export async function requireAuthenticatedUser(): Promise<
  | { user: User; errorResponse: null }
  | { user: null; errorResponse: NextResponse }
> {
  if (!isSupabaseConfigured()) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Konfigurasi Supabase belum tersedia di server." },
        { status: 503 }
      ),
    };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Sesi tidak valid. Silakan masuk terlebih dahulu." },
        { status: 401 }
      ),
    };
  }

  return { user, errorResponse: null };
}
