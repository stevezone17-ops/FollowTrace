"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Workspace } from "./workspace-manager";

export function PrivacyPanel({ workspace, onDeleted }: { workspace: Workspace; onDeleted: (all: boolean) => void }) {
  const [operation, setOperation] = useState<"workspace" | "all">();
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (operation) dialog.current?.showModal(); }, [operation]);
  function close() { if (!busy) { dialog.current?.close(); setOperation(undefined); setPassword(""); setConfirmation(""); setError(""); } }
  async function remove(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: identityError } = await supabase.auth.getUser();
      if (identityError || !data.user?.email) throw new Error("Sign in again to verify your identity.");
      const { error: authError } = await supabase.auth.signInWithPassword({ email: data.user.email, password });
      if (authError) throw new Error("Current password verification failed.");
      const path = operation === "all" ? "/api/v1/workspaces/delete-all/confirm" : `/api/v1/workspaces/${workspace.id}/delete`;
      await authenticatedApiRequest(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmation }), timeoutMs: 60000 });
      dialog.current?.close(); onDeleted(operation === "all"); setOperation(undefined); setConfirmation("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Deletion failed."); }
    finally { setPassword(""); setBusy(false); }
  }
  const expected = operation === "all" ? "DELETE ALL ANALYTICS" : workspace.handle;
  return <section aria-labelledby="privacy-heading" className="space-y-6">
    <div><h2 id="privacy-heading" className="text-xl font-semibold">Privacy & data</h2><p className="mt-2 text-sm text-muted">You control your stored analytics. Raw Instagram archives are discarded after processing. Saved snapshots retain normalized usernames, relationship dates, account identity, counts and validation metadata until deletion.</p></div>
    <div className="divide-y divide-border rounded-md border border-border">
      <div className="p-5"><h3 className="font-medium">Download your analytics</h3><p className="mt-2 text-sm text-muted">Use Reports to download account-specific lists, changes and snapshot summaries as CSV or JSON. Repeat for each workspace. Local downloads remain on your device after server deletion.</p></div>
      <div className="p-5"><h3 className="font-medium">Delete a snapshot</h3><p className="mt-2 text-sm text-muted">Open Snapshot History to delete individual snapshots and their relationship records. Your explicit account workspace remains available.</p></div>
      <div className="p-5"><h3 className="font-medium">Delete @{workspace.handle}</h3><p className="my-3 text-sm text-muted">Permanently removes this workspace, every saved snapshot, and its relationship records. Other Instagram workspaces and your FollowTrace sign-in remain.</p><Button variant="outline" onClick={() => setOperation("workspace")}>Delete this Instagram workspace</Button></div>
      <div className="p-5"><h3 className="font-medium">Delete all Instagram analytics</h3><p className="my-3 text-sm text-muted">Permanently removes every Instagram workspace and all saved analytics in your FollowTrace account. Your FollowTrace profile and sign-in remain.</p><Button variant="outline" onClick={() => setOperation("all")}>Delete all analytics data</Button></div>
      <div className="p-5"><h3 className="font-medium">FollowTrace account security</h3><p className="my-3 text-sm text-muted">Manage your password, sign out, or delete your FollowTrace account and its associated data.</p><a href="/settings/security" className="text-sm underline underline-offset-4">Open account security</a></div>
    </div>
    <p className="text-xs text-muted">Deletion cannot remove copies you downloaded or shared. Provider-managed backups may follow a separate retention schedule; commercial retention and legal documents require review before release.</p>
    <a href="/data-policy" className="inline-block text-sm underline underline-offset-4">Data processing, retention and deletion guide</a>
    <dialog ref={dialog} role="alertdialog" aria-labelledby="deletion-title" aria-describedby="deletion-description" onCancel={event => { if (busy) event.preventDefault(); else close(); }} className="m-auto w-full max-w-lg rounded-lg border border-border bg-surface p-6 text-foreground backdrop:bg-black/50">
      <form onSubmit={event => void remove(event)} className="space-y-4">
        <h3 id="deletion-title" className="text-lg font-semibold">{operation === "all" ? "Delete all Instagram analytics?" : "Delete this workspace?"}</h3>
        <p id="deletion-description" className="text-sm text-muted">This permanently deletes {operation === "all" ? "all your workspaces and saved analytics" : `@${workspace.handle} and all its snapshots`}. This action cannot be undone.</p>
        <label className="block text-sm">Type {expected}<Input aria-label="Deletion confirmation" value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy} autoComplete="off" required /></label>
        <label className="block text-sm">Current FollowTrace password<PasswordInput aria-label="Confirm current password" value={password} onChange={event => setPassword(event.target.value)} disabled={busy} autoComplete="current-password" required /></label>
        {error && <p role="alert" className="text-sm">{error}</p>}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy || confirmation !== expected || !password}>{busy ? "Deleting…" : "Permanently delete data"}</Button><Button variant="outline" disabled={busy} onClick={close}>Cancel</Button></div>
      </form>
    </dialog>
  </section>;
}
