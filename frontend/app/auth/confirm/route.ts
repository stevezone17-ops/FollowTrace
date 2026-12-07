import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/redirect";
import { createSupabaseRouteHandlerClient } from "@/lib/supabase/route-handler";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type") as EmailOtpType | null;
  const next = sanitizeRedirectPath(searchParams.get("next"), "/dashboard");

  if (!env.isSupabaseConfigured) {
    return NextResponse.redirect(
      `${origin}/sign-in?message=${encodeURIComponent(
        "Supabase authentication is not configured yet."
      )}`
    );
  }

  if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType)) {
    const successResponse = NextResponse.redirect(`${origin}${next}`);
    const supabase = createSupabaseRouteHandlerClient(request, successResponse);

    const { error } = await supabase.auth.verifyOtp({
      type: rawType,
      token_hash: tokenHash,
    });

    if (!error) {
      return successResponse;
    }
  }

  return NextResponse.redirect(
    `${origin}/sign-in?message=${encodeURIComponent(
      "Verification link is invalid or expired. Please request a new link."
    )}`
  );
}
