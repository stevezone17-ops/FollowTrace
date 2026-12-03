export type AppEnvironment = "development" | "production" | "test";

interface FrontendEnvConfig {
  apiBaseUrl: string;
  appEnv: AppEnvironment;
  isProduction: boolean;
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

export const env: FrontendEnvConfig = {
  apiBaseUrl: normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL),
  appEnv: resolveAppEnv(process.env.NEXT_PUBLIC_APP_ENV),
  isProduction: resolveAppEnv(process.env.NEXT_PUBLIC_APP_ENV) === "production",
};
