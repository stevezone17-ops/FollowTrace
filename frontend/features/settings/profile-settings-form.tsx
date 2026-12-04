"use client";

import * as React from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { env } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface ProfileSettingsFormProps {
  userId: string;
  email: string;
  createdAt: string;
  initialDisplayName: string;
}

export function ProfileSettingsForm({
  userId,
  email,
  createdAt,
  initialDisplayName,
}: ProfileSettingsFormProps) {
  const [displayName, setDisplayName] = React.useState(initialDisplayName);
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  );
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [savedMessage, setSavedMessage] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);
    setServerError(null);
    setSavedMessage(null);

    const trimmed = displayName.trim();
    if (trimmed.length > 60) {
      setValidationError("Display name must be 60 characters or fewer.");
      return;
    }

    if (!env.isSupabaseConfigured) {
      setServerError("Supabase is not configured in this environment.");
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: profileError } = await supabase.from("profiles").upsert(
        {
          id: userId,
          display_name: trimmed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (profileError) {
        setServerError(profileError.message);
        return;
      }

      const { error: metaError } = await supabase.auth.updateUser({
        data: { display_name: trimmed },
      });

      if (metaError) {
        setServerError(metaError.message);
        return;
      }

      setDisplayName(trimmed);
      setSavedMessage("Profile settings saved.");
    } catch {
      setServerError("Unable to save profile settings. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Settings</CardTitle>
        <CardDescription>
          Manage your FollowTrace display name. We collect only the minimum
          account details required to operate your workspace.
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

        {savedMessage && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-medium text-foreground"
            >
              Display name
            </label>
            <Input
              id="profile-display-name"
              type="text"
              maxLength={60}
              placeholder="e.g., Maya Lin"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              aria-invalid={Boolean(validationError)}
              disabled={isSaving}
            />
            {validationError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {validationError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-email"
                className="block text-xs font-medium text-muted"
              >
                Email address (read-only)
              </label>
              <Input
                id="profile-email"
                type="email"
                value={email}
                readOnly
                disabled
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-created"
                className="block text-xs font-medium text-muted"
              >
                Account created (read-only)
              </label>
              <Input
                id="profile-created"
                type="text"
                value={createdAt}
                readOnly
                disabled
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-user-id"
              className="block text-xs font-medium text-muted"
            >
              User ID (read-only)
            </label>
            <Input
              id="profile-user-id"
              type="text"
              value={userId}
              readOnly
              disabled
              className="font-mono text-xs"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
