"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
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
import { validateSignUpInput } from "@/lib/auth-validation";
import { env } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function SignUpForm() {
  const submittingRef = React.useRef(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedEmail, setSubmittedEmail] = React.useState<string | null>(
    null
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    setServerError(null);

    const validation = validateSignUpInput({
      email,
      password,
      confirmPassword,
    });
    setFieldErrors(validation.errors);
    if (!validation.valid) return;

    if (!env.isSupabaseConfigured) {
      setServerError(
        "Supabase authentication is not configured in this environment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable registration."
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    authDebugLog("sign_up_submit");
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (error) {
        authDebugLog("sign_up_error", { code: error.code ?? "unknown" });
        setServerError(error.message);
        return;
      }

      if (data.user) {
        authDebugLog("sign_up_success", {
          hasSession: Boolean(data.session),
        });
        setSubmittedEmail(email.trim());
      }
    } catch {
      setServerError(
        "Unable to reach authentication service. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (submittedEmail) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 mb-1">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-xs font-mono uppercase tracking-wider">
              Verification Required
            </span>
          </div>
          <CardTitle className="text-xl">Check your email</CardTitle>
          <CardDescription>
            We sent a confirmation link to{" "}
            <span className="font-medium text-foreground">{submittedEmail}</span>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border bg-surface-elevated p-4 text-xs text-muted leading-relaxed">
            Click the verification link in your inbox to activate your
            FollowTrace account. You must verify your email before signing in.
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/sign-in"
              className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
            >
              Go to Sign In
            </Link>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setSubmittedEmail(null);
                setPassword("");
                setConfirmPassword("");
              }}
            >
              Use another email
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <Badge variant="muted" className="w-fit mb-2">
          FollowTrace Account
        </Badge>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>
          Register with your email address. FollowTrace never asks for your
          Instagram password.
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
              validation is active, and live sign-up will activate once keys are
              provided.
            </span>
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="signup-email"
              className="block text-xs font-medium text-foreground"
            >
              Email address
            </label>
            <Input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? "signup-email-error" : undefined
              }
              disabled={isSubmitting}
              required
            />
            {fieldErrors.email && (
              <p
                id="signup-email-error"
                className="text-xs text-rose-600 dark:text-rose-400"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="signup-password"
              className="block text-xs font-medium text-foreground"
            >
              Password
            </label>
            <PasswordInput
              id="signup-password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters with letters & numbers"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "signup-password-error" : undefined
              }
              disabled={isSubmitting}
              required
            />
            {fieldErrors.password && (
              <p
                id="signup-password-error"
                className="text-xs text-rose-600 dark:text-rose-400"
              >
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="signup-confirm-password"
              className="block text-xs font-medium text-foreground"
            >
              Confirm password
            </label>
            <PasswordInput
              id="signup-confirm-password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword
                  ? "signup-confirm-error"
                  : undefined
              }
              disabled={isSubmitting}
              required
            />
            {fieldErrors.confirmPassword && (
              <p
                id="signup-confirm-error"
                className="text-xs text-rose-600 dark:text-rose-400"
              >
                {fieldErrors.confirmPassword}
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
                Creating account...
              </>
            ) : (
              "Create Account"
            )}
          </Button>
        </form>

        <div className="mt-5 space-y-2 border-t border-border pt-4 text-center text-xs text-muted">
          <p>
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-foreground hover:underline"
            >
              Sign in
            </Link>
          </p>
          <p>
            By creating an account, you acknowledge our{" "}
            <Link href="/privacy" className="text-accent hover:underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/terms" className="text-accent hover:underline">
              Terms
            </Link>
            .
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
