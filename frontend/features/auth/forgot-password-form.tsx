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
import { validateEmail } from "@/lib/auth-validation";
import { env } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    if (!env.isSupabaseConfigured) {
      setEmailError(
        "Supabase authentication is not configured in this environment."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
    } catch {
      // Intentionally fall through to generic confirmation to prevent account enumeration.
    } finally {
      setIsSubmitting(false);
      setSubmitted(true);
    }
  }

  if (submitted) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 mb-1">
            <MailCheck className="h-5 w-5" />
            <span className="text-xs font-mono uppercase tracking-wider">
              Request Received
            </span>
          </div>
          <CardTitle className="text-xl">Check your inbox</CardTitle>
          <CardDescription>
            If an account exists for that email address, we have sent password
            reset instructions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border bg-surface-elevated p-3.5 text-xs text-muted leading-relaxed">
            For security, reset links expire after a short window. If you do not
            see the email, check your spam folder or request a new link.
          </div>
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

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <Badge variant="muted" className="w-fit mb-2">
          Password Recovery
        </Badge>
        <CardTitle className="text-xl">Reset your password</CardTitle>
        <CardDescription>
          Enter your FollowTrace account email and we will send a password reset
          link if the address is registered.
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
              Supabase environment variables are not configured yet.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="block text-xs font-medium text-foreground"
            >
              Email address
            </label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(emailError)}
              disabled={isSubmitting}
              required
            />
            {emailError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {emailError}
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
                Sending instructions...
              </>
            ) : (
              "Send Reset Link"
            )}
          </Button>
        </form>

        <div className="mt-5 border-t border-border pt-4 text-center text-xs text-muted">
          Remembered your password?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-foreground hover:underline"
          >
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
