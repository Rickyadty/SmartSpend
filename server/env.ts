import "server-only";

export interface ServerEnv {
  supabaseServiceRoleKey: string | null;
  geminiApiKey: string | null;
  geminiModel: string;
}

export function getServerEnv(): ServerEnv {
  const supabaseServiceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || null;
  const geminiModel =
    process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  return {
    supabaseServiceRoleKey,
    geminiApiKey,
    geminiModel,
  };
}
