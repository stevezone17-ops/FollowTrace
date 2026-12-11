"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authenticatedApiRequest } from "@/lib/authenticated-api";

export type Workspace = {
  id: string; handle: string; display_name: string;
  created_at: string; last_accessed_at: string | null;
};

export function WorkspaceManager({ selected, onSaved }: {
  selected?: Workspace; onSaved: (workspace: Workspace) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function start(edit: boolean) {
    setEditing(edit); setHandle(edit ? selected?.handle ?? "" : "");
    setName(edit ? selected?.display_name ?? "" : ""); setError(""); setNotice("");
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const workspace = await authenticatedApiRequest<Workspace>(
        "/api/v1/workspaces" + (editing && selected ? "/" + selected.id : ""), {
          method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ handle: handle.trim().toLowerCase(), display_name: name.trim() }),
        });
      onSaved(workspace); setNotice(editing ? "Account updated." : "Account created.");
      setEditing(false); setHandle(""); setName("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Account could not be saved."); }
    finally { setBusy(false); }
  }
  return <section aria-labelledby="accounts-heading" className="space-y-4">
    <div><h2 id="accounts-heading" className="text-xl font-semibold">Instagram accounts</h2>
      <p className="mt-1 text-sm text-muted">Keep each account’s exports and history separate. Instagram passwords are never requested.</p></div>
    {selected && <div className="border-b border-border pb-4">
      <p className="font-medium">{selected.display_name || selected.handle}</p>
      <p className="text-sm text-muted">@{selected.handle}</p>
      <Button variant="outline" className="mt-3" disabled={busy} onClick={() => start(true)}>Edit selected account</Button>
    </div>}
    <form onSubmit={event => void save(event)} className="max-w-lg space-y-3">
      <h3 className="font-medium">{editing ? "Edit account" : "Create an account workspace"}</h3>
      <div><label htmlFor="workspace-handle" className="text-sm">Instagram handle</label>
        <Input id="workspace-handle" value={handle} required maxLength={30} pattern="[a-zA-Z0-9._]{1,30}"
          autoComplete="off" disabled={busy} onChange={event => setHandle(event.target.value)} /></div>
      <div><label htmlFor="workspace-name" className="text-sm">Display name (optional)</label>
        <Input id="workspace-name" value={name} maxLength={80} disabled={busy} onChange={event => setName(event.target.value)} /></div>
      {editing && <p className="text-sm text-muted">Changing the handle keeps the same workspace and saved history. Confirm that the exports still belong to this account.</p>}
      <div className="flex gap-2"><Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save account" : "Create account"}</Button>
        {editing && <Button variant="ghost" disabled={busy} onClick={() => start(false)}>Cancel edit</Button>}</div>
    </form>
    {error && <p role="alert" className="text-sm">{error}</p>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
  </section>;
}
