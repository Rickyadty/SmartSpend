import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/supabase/route-rules";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeRedirectPath(searchParams.get("next"), "/onboarding");

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(`${origin}/masuk?error=auth_callback`);
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/masuk?error=auth_callback`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
