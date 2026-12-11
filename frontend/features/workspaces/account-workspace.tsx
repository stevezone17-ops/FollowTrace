"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ExportWorkspace } from "@/features/dashboard/export-workspace";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import { WorkspaceManager, type Workspace } from "./workspace-manager";
import { ReportPanel } from "./report-panel";

export function AccountWorkspace() {
  const [items, setItems] = useState<Workspace[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [showAccounts, setShowAccounts] = useState(false);
  const [showReports, setShowReports] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    authenticatedApiRequest<Workspace[]>(`/api/v1/workspaces?limit=100&offset=${offset}`, { signal: controller.signal }).then(rows => {
      if (controller.signal.aborted) return;
      setItems(previous => offset ? [...previous, ...rows] : rows);
      setHasMore(rows.length === 100);
      if (!offset) setSelectedId(previous => rows.some(row => row.id === previous) ? previous : rows[0]?.id ?? "");
    }).catch(cause => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Accounts unavailable.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [offset]);
  const selected = items.find(row => row.id === selectedId);
  async function switchAccount(identifier: string) {
    setBusy(true); setError("");
    try {
      await authenticatedApiRequest(`/api/v1/workspaces/${identifier}/access`, { method: "POST" });
      setSelectedId(identifier);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Account selection failed."); }
    finally { setBusy(false); }
  }
  function saved(workspace: Workspace) {
    setItems(previous => [workspace, ...previous.filter(row => row.id !== workspace.id)]);
    setSelectedId(workspace.id);
    void switchAccount(workspace.id);
  }
  if (loading) return <div role="status" aria-busy="true" className="border border-border p-6">Loading Instagram accounts…</div>;
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end gap-3 border-b border-border pb-5">
      <div className="min-w-0 flex-1"><label htmlFor="account-switcher" className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted">Instagram workspace</label>
        <select id="account-switcher" disabled={busy || !items.length} value={selectedId}
          onChange={event => void switchAccount(event.target.value)} className="w-full max-w-sm rounded-md border border-border bg-surface px-3 py-2 text-sm">
          {!items.length && <option value="">No accounts yet</option>}
          {items.map(row => <option key={row.id} value={row.id}>{row.display_name ? `${row.display_name} · ` : ""}@{row.handle}</option>)}
        </select></div>
      <Button variant="outline" onClick={() => setShowAccounts(value => !value)} aria-expanded={showAccounts}>Manage accounts</Button>
      <Button variant="outline" disabled={!selected} onClick={() => setShowReports(value => !value)} aria-expanded={showReports}>{showReports ? "Back to analytics" : "Reports"}</Button>
      {hasMore && <Button variant="ghost" onClick={() => setOffset(value => value + 100)}>Load more accounts</Button>}
    </div>
    {error && <div role="alert" className="border border-border p-4 text-sm"><p>{error}</p>
      <p>Workspace management requires the latest database migrations. Existing snapshot history remains available below.</p></div>}
    {(showAccounts || !items.length) && <WorkspaceManager key={`manager:${selectedId}`} selected={selected} onSaved={saved} />}
    {selected ? showReports ? <ReportPanel key={`reports:${selected.id}`} workspace={selected} /> : <ExportWorkspace key={`export:${selected.id}:${selected.handle}`} workspace={selected} /> : error ? <ExportWorkspace /> :
      <p className="py-8 text-sm text-muted">Create an Instagram account workspace to organize your first export. Each account keeps an independent history.</p>}
  </div>;
}
