import { env } from "@/lib/env";

// Browser and server clients must agree. HttpOnly is incompatible with this
// Supabase SSR browser client; do not claim these cookies are HttpOnly.
export const authCookieOptions = { secure: env.isProduction, sameSite: "lax" as const, path: "/" };
