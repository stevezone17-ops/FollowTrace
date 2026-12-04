"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { SignOutButton } from "@/components/auth/sign-out-button";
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
import { apiRequest, ApiRequestError } from "@/lib/api-client";
import { validatePassword } from "@/lib/auth-validation";
import { env } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface SecuritySettingsPanelProps {
  userEmail: string;
}

export function SecuritySettingsPanel({
  userEmail,
}: SecuritySettingsPanelProps) {
  const router = useRouter();

  // Password change state
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [pwError, setPwError] = React.useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = React.useState<string | null>(null);
  const [pwLoading, setPwLoading] = React.useState(false);

  // Account deletion state
  const [deletePassword, setDeletePassword] = React.useState("");
  const [deleteConfirmText, setDeleteConfirmText] = React.useState("");
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = React.useState(false);

  async function handlePasswordChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword) {
      setPwError("Enter your current password to reauthenticate.");
      return;
    }

    const newPwErr = validatePassword(newPassword);
    if (newPwErr) {
      setPwError(newPwErr);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPwError("New passwords do not match.");
      return;
    }

    if (!env.isSupabaseConfigured) {
      setPwError("Supabase is not configured in this environment.");
      return;
    }

    setPwLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();

      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: currentPassword,
      });

      if (reauthError) {
        setPwError("Current password is incorrect.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setPwError(updateError.message);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPwSuccess("Password updated successfully.");
    } catch {
      setPwError("Unable to update password. Please try again.");
    } finally {
      setPwLoading(false);
    }
  }

  async function handleAccountDelete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError(null);

    if (deleteConfirmText.trim() !== "DELETE") {
      setDeleteError('Type "DELETE" exactly to confirm account deletion.');
      return;
    }

    if (!deletePassword) {
      setDeleteError("Enter your current password to reauthenticate.");
      return;
    }

    if (!env.isSupabaseConfigured) {
      setDeleteError("Supabase is not configured in this environment.");
      return;
    }

    setDeleteLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();

      // Reauthenticate before sensitive deletion
      const { data: reauthData, error: reauthError } =
        await supabase.auth.signInWithPassword({
          email: userEmail,
          password: deletePassword,
        });

      if (reauthError || !reauthData.session?.access_token) {
        setDeleteError("Password verification failed. Account was not deleted.");
        return;
      }

      await apiRequest("/api/v1/users/me/delete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${reauthData.session.access_token}`,
        },
      });

      await supabase.auth.signOut();
      router.push(
        `/sign-in?message=${encodeURIComponent("Your account has been deleted.")}`
      );
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setDeleteError(error.message);
      } else {
        setDeleteError("Unable to complete account deletion.");
      }
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Session Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent" />
              Active Session
            </CardTitle>
            <Badge variant="success">Authenticated</Badge>
          </div>
          <CardDescription>
            Signed in as <span className="font-mono text-foreground">{userEmail}</span>.
            Sessions are managed via secure HTTP cookies.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <span className="text-xs text-muted">
            Sign out of your current FollowTrace session on this device.
          </span>
          <SignOutButton />
        </CardContent>
      </Card>

      {/* Password Change */}
      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>
            Reauthenticate with your current password before setting a new one.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pwError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
            >
              {pwError}
            </div>
          )}

          {pwSuccess && (
            <div
              role="status"
              className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{pwSuccess}</span>
            </div>
          )}

          <form onSubmit={handlePasswordChange} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="current-password"
                className="block text-xs font-medium text-foreground"
              >
                Current password
              </label>
              <PasswordInput
                id="current-password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={pwLoading}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-password"
                  className="block text-xs font-medium text-foreground"
                >
                  New password
                </label>
                <PasswordInput
                  id="new-password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={pwLoading}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-new-password"
                  className="block text-xs font-medium text-foreground"
                >
                  Confirm new password
                </label>
                <PasswordInput
                  id="confirm-new-password"
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  disabled={pwLoading}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={pwLoading}>
                {pwLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Password"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Account Deletion */}
      <Card className="border-rose-500/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
            <AlertTriangle className="h-4 w-4" />
            Delete Account
          </CardTitle>
          <CardDescription>
            Permanently remove your FollowTrace account and associated profile
            data via a verified server-side operation. This action cannot be
            undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {deleteError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
            >
              {deleteError}
            </div>
          )}

          <form onSubmit={handleAccountDelete} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="delete-confirm-text"
                  className="block text-xs font-medium text-foreground"
                >
                  Type <span className="font-mono">DELETE</span> to confirm
                </label>
                <Input
                  id="delete-confirm-text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  disabled={deleteLoading}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="delete-password"
                  className="block text-xs font-medium text-foreground"
                >
                  Current password (reauthentication)
                </label>
                <PasswordInput
                  id="delete-password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  disabled={deleteLoading}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="outline"
                disabled={deleteLoading}
                className="border-rose-500/40 text-rose-700 hover:bg-rose-500/10 dark:text-rose-400"
              >
                {deleteLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Deleting account...
                  </>
                ) : (
                  "Permanently Delete Account"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
