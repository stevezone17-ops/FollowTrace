import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { authDebugLog } from "@/lib/auth-diagnostics";
import { env } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/redirect";
import {
  applyResponseCookies,
  createSupabaseRouteHandlerClient,
} from "@/lib/supabase/route-handler";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "recovery",
  "email_change",
  "email",
]);

function redirectToSignIn(origin: string, message: string): NextResponse {
  return NextResponse.redirect(
    `${origin}/sign-in?message=${encodeURIComponent(message)}`
  );
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type") as EmailOtpType | null;
  const errorParam = searchParams.get("error");
  const errorCode = searchParams.get("error_code");
  const next = sanitizeRedirectPath(searchParams.get("next"), "/dashboard");

  if (!env.isSupabaseConfigured) {
    return redirectToSignIn(
      origin,
      "Supabase authentication is not configured yet."
    );
  }

  if (errorParam || errorCode) {
    const message =
      errorCode === "otp_expired"
        ? "This authentication link has expired. Please request a new one or sign in."
        : "Authentication link is invalid or has expired. Please try again.";
    return redirectToSignIn(origin, message);
  }

  const successResponse = NextResponse.redirect(`${origin}${next}`);
  const supabase = createSupabaseRouteHandlerClient(request, successResponse);

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      authDebugLog("callback_pkce_success", { next });
      return successResponse;
    }

    authDebugLog("callback_pkce_error", {
      code: error.code ?? "unknown",
      status: error.status ?? null,
    });

    // If a prefetch or prior request already consumed the code and established
    // a session in cookies, honor the existing authenticated session.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      return applyResponseCookies(successResponse, NextResponse.redirect(`${origin}${next}`));
    }

    const msg = error.message.toLowerCase();
    if (msg.includes("code verifier") || msg.includes("code_verifier")) {
      return redirectToSignIn(
        origin,
        "Verification link opened without matching browser session cookies. If your email was just confirmed, please sign in with your email and password."
      );
    }

    return redirectToSignIn(
      origin,
      "Authentication link is invalid, expired, or has already been used. Please sign in or request a new link."
    );
  }

  if (tokenHash && otpType && ALLOWED_OTP_TYPES.has(otpType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: otpType,
      token_hash: tokenHash,
    });
    if (!error) {
      return successResponse;
    }

    return redirectToSignIn(
      origin,
      "Verification link is invalid or has expired. Please request a new link."
    );
  }

  // Handle direct visit to /auth/callback when already signed in
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    return applyResponseCookies(successResponse, NextResponse.redirect(`${origin}${next}`));
  }

  return redirectToSignIn(
    origin,
    "Authentication link is missing required verification parameters. Please sign in or request a new link."
  );
}
