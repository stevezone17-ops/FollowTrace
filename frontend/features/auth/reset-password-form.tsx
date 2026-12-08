"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PasswordInput } from "@/components/ui/password-input";
import { validatePassword } from "@/lib/auth-validation";
import { env } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type RecoverySessionState = "checking" | "ready" | "invalid";

export function ResetPasswordForm() {
  const [sessionState, setSessionState] =
    React.useState<RecoverySessionState>("checking");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [completed, setCompleted] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    async function verifyRecoverySession() {
      if (!env.isSupabaseConfigured) {
        if (active) setSessionState("invalid");
        return;
      }

      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (!active) return;
        setSessionState(user && !error ? "ready" : "invalid");
      } catch {
        if (active) setSessionState("invalid");
      }
    }

    void verifyRecoverySession();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const errors: Record<string, string> = {};
    const passwordErr = validatePassword(password);
    if (passwordErr) errors.password = passwordErr;
    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your new password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setServerError(error.message);
        return;
      }
      setCompleted(true);
    } catch {
      setServerError("Unable to update password. Please request a new link.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (sessionState === "checking") {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="py-12 text-center text-sm text-muted">
          Verifying recovery session...
        </CardContent>
      </Card>
    );
  }

  if (sessionState === "invalid") {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-1">
            <AlertTriangle className="h-5 w-5" />
            <span className="text-xs font-mono uppercase tracking-wider">
              Link Expired or Invalid
            </span>
          </div>
          <CardTitle className="text-xl">Recovery session unavailable</CardTitle>
          <CardDescription>
            This password reset link is invalid, already used, or has expired.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Link
            href="/forgot-password"
            className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
          >
            Request a New Reset Link
          </Link>
          <Link
            href="/sign-in"
            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-elevated"
          >
            Back to Sign In
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (completed) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 mb-1">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-xs font-mono uppercase tracking-wider">
              Password Updated
            </span>
          </div>
          <CardTitle className="text-xl">Your password has been reset</CardTitle>
          <CardDescription>
            You can now continue to your FollowTrace workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/dashboard"
            className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
          >
            Continue to Dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <Badge variant="muted" className="w-fit mb-2">
          Password Recovery
        </Badge>
        <CardTitle className="text-xl">Set a new password</CardTitle>
        <CardDescription>
          Choose a strong password of at least 8 characters with letters and
          numbers.
        </CardDescription>
      </CardHeader>
      <CardContent>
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
              htmlFor="reset-password"
              className="block text-xs font-medium text-foreground"
            >
              New password
            </label>
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              disabled={isSubmitting}
              required
            />
            {fieldErrors.password && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm-password"
              className="block text-xs font-medium text-foreground"
            >
              Confirm new password
            </label>
            <PasswordInput
              id="reset-confirm-password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              disabled={isSubmitting}
              required
            />
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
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
                Updating password...
              </>
            ) : (
              "Update Password"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
