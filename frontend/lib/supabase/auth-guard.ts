import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Server-side authentication guard for protected App Router pages.
 * Always verifies user identity via Supabase `getUser()` on the server.
 */
export async function requireAuthenticatedUser(
  intendedPath = "/dashboard"
): Promise<{ user: User }> {
  const safePath = sanitizeRedirectPath(intendedPath, "/dashboard");

  if (!env.isSupabaseConfigured) {
    redirect(`/sign-in?next=${encodeURIComponent(safePath)}`);
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect(`/sign-in?next=${encodeURIComponent(safePath)}`);
  }

  return { user };
}
