"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, MailCheck, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { authDebugLog } from "@/lib/auth-diagnostics";
import { validateSignInInput } from "@/lib/auth-validation";
import { env } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/redirect";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface SignInFormProps {
  nextPath?: string;
  initialMessage?: string;
}

export function SignInForm({ nextPath, initialMessage }: SignInFormProps) {
  const safeNext = sanitizeRedirectPath(nextPath, "/dashboard");
  const submittingRef = React.useRef(false);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [bannerMessage, setBannerMessage] = React.useState<string | null>(
    initialMessage ?? null
  );
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = React.useState(false);
  const [resendMessage, setResendMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isResending, setIsResending] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    setBannerMessage(null);
    setServerError(null);
    setNeedsVerification(false);
    setResendMessage(null);

    const validation = validateSignInInput({ email, password });
    setFieldErrors(validation.errors);
    if (!validation.valid) return;

    if (!env.isSupabaseConfigured) {
      setServerError(
        "Supabase authentication is not configured in this environment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable sign-in."
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    authDebugLog("sign_in_submit", { nextPath: safeNext });
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        authDebugLog("sign_in_error", {
          code: error.code ?? "unknown",
          status: error.status ?? null,
        });
        const lower = error.message.toLowerCase();
        if (lower.includes("email not confirmed")) {
          setNeedsVerification(true);
          setServerError(
            "Your email address is not verified yet. Check your inbox or resend the confirmation email below."
          );
        } else {
          setServerError(error.message);
        }
        return;
      }

      authDebugLog("sign_in_success", {
        hasSession: Boolean(data.session),
        redirectTo: safeNext,
      });

      // Full-document navigation ensures newly written SSR cookies are sent
      // directly to proxy.ts and Server Components without RSC cache races.
      window.location.assign(safeNext);
    } catch {
      setServerError(
        "Unable to reach authentication service. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleResendVerification() {
    if (!email.trim() || !env.isSupabaseConfigured) return;
    setIsResending(true);
    setResendMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (error) {
        setServerError(error.message);
      } else {
        setResendMessage(
          "Verification email sent. Please check your inbox and spam folder."
        );
      }
    } catch {
      setServerError("Failed to resend verification email.");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <Badge variant="muted" className="w-fit mb-2">
          FollowTrace Account
        </Badge>
        <CardTitle className="text-xl">Sign in to FollowTrace</CardTitle>
        <CardDescription>
          Access your workspace. FollowTrace never asks for your Instagram
          password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!env.isSupabaseConfigured && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Supabase environment variables are not configured yet. Form
              validation is active, and live sign-in will activate once keys are
              provided.
            </span>
          </div>
        )}

        {bannerMessage && !serverError && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-border bg-surface-elevated p-3 text-xs text-foreground"
          >
            {bannerMessage}
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            className="mb-4 space-y-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
          >
            <p>{serverError}</p>
            {needsVerification && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResendVerification}
                disabled={isResending}
                className="mt-1"
              >
                {isResending ? "Sending..." : "Resend verification email"}
              </Button>
            )}
          </div>
        )}

        {resendMessage && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300"
          >
            <MailCheck className="h-4 w-4 shrink-0" />
            <span>{resendMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="signin-email"
              className="block text-xs font-medium text-foreground"
            >
              Email address
            </label>
            <Input
              id="signin-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? "signin-email-error" : undefined
              }
              disabled={isSubmitting}
              required
            />
            {fieldErrors.email && (
              <p
                id="signin-email-error"
                className="text-xs text-rose-600 dark:text-rose-400"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="signin-password"
                className="block text-xs font-medium text-foreground"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-accent hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="signin-password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "signin-password-error" : undefined
              }
              disabled={isSubmitting}
              required
            />
            {fieldErrors.password && (
              <p
                id="signin-password-error"
                className="text-xs text-rose-600 dark:text-rose-400"
              >
                {fieldErrors.password}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>

        <div className="mt-5 border-t border-border pt-4 text-center text-xs text-muted">
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-foreground hover:underline"
          >
            Create one
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
