export type AppEnvironment = "development" | "production" | "test";

interface FrontendEnvConfig {
  apiBaseUrl: string;
  appEnv: AppEnvironment;
  isProduction: boolean;
  supabaseUrl: string;
  supabasePublishableKey: string;
  isSupabaseConfigured: boolean;
}

function normalizeBaseUrl(rawUrl: string | undefined): string {
  const fallback = "http://localhost:8000";
  const candidate = rawUrl?.trim() || fallback;
  return candidate.replace(/\/+$/, "");
}

function resolveAppEnv(rawEnv: string | undefined): AppEnvironment {
  if (rawEnv === "production" || rawEnv === "test") {
    return rawEnv;
  }
  return "development";
}

function isPlaceholderSupabaseValue(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return (
    trimmed.length === 0 ||
    trimmed.includes("your-project-ref") ||
    trimmed.includes("your-supabase-")
  );
}

const rawSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const rawSupabaseKey =
  (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim() ?? "";

export const env: FrontendEnvConfig = {
  apiBaseUrl: normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL),
  appEnv: resolveAppEnv(process.env.NEXT_PUBLIC_APP_ENV),
  isProduction: resolveAppEnv(process.env.NEXT_PUBLIC_APP_ENV) === "production",
  supabaseUrl: rawSupabaseUrl,
  supabasePublishableKey: rawSupabaseKey,
  isSupabaseConfigured:
    !isPlaceholderSupabaseValue(rawSupabaseUrl) &&
    !isPlaceholderSupabaseValue(rawSupabaseKey) &&
    /^https?:\/\/.+/.test(rawSupabaseUrl),
};
