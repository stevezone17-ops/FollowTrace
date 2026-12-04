import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeRedirectPath(searchParams.get("next"), "/dashboard");

  if (!env.isSupabaseConfigured) {
    return NextResponse.redirect(
      `${origin}/sign-in?message=${encodeURIComponent(
        "Supabase authentication is not configured yet."
      )}`
    );
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/sign-in?message=${encodeURIComponent(
      "Authentication link is invalid or has expired. Please try again."
    )}`
  );
}
