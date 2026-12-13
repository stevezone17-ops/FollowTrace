"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ExportWorkspace } from "@/features/dashboard/export-workspace";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import { WorkspaceManager, type Workspace } from "./workspace-manager";
import { ReportPanel } from "./report-panel";
import { WorkspaceNavigation, workspaceViews, type WorkspaceView } from "./workspace-navigation";
import { OverviewPanel } from "./overview-panel";
import { RelationshipPanel } from "./relationship-panel";
import { SnapshotHistory } from "@/features/dashboard/snapshot-history";
import { PrivacyPanel } from "./privacy-panel";
import { GrowthPanel } from "./growth-panel";

export function AccountWorkspace({ initialView = "overview" }: { initialView?: WorkspaceView } = {}) {
  const [items, setItems] = useState<Workspace[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [view, setView] = useState<WorkspaceView>(initialView);
  const [notice, setNotice] = useState("");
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
  function deleted(all: boolean) {
    const remaining = all ? [] : items.filter(item => item.id !== selectedId);
    setItems(remaining); setSelectedId(remaining[0]?.id ?? "");
    setNotice(all ? "All stored Instagram analytics were deleted." : "Workspace and its saved analytics were deleted.");
    setView("accounts");
  }
  return <div className="overflow-hidden rounded-lg border border-border bg-surface lg:flex">
    <WorkspaceNavigation view={view} onChange={setView} />
    <div className="min-w-0 flex-1 space-y-6 p-4 sm:p-6">
    <div className="flex flex-wrap items-end gap-3 border-b border-border pb-5">
      <div className="min-w-0 flex-1"><label htmlFor="account-switcher" className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted">Instagram workspace</label>
        <select id="account-switcher" disabled={busy || !items.length} value={selectedId}
          onChange={event => void switchAccount(event.target.value)} className="w-full max-w-sm rounded-md border border-border bg-surface px-3 py-2 text-sm">
          {!items.length && <option value="">No accounts yet</option>}
          {items.map(row => <option key={row.id} value={row.id}>{row.display_name ? `${row.display_name} · ` : ""}@{row.handle}</option>)}
        </select></div>
      <Button variant="outline" onClick={() => setView("accounts")}>Manage accounts</Button>
      {hasMore && <Button variant="ghost" onClick={() => setOffset(value => value + 100)}>Load more accounts</Button>}
    </div>
    <p className="text-xs text-muted">Workspace <span aria-hidden="true">/</span> {workspaceViews.find(item => item.id === view)?.label}</p>
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {error && <div role="alert" className="border border-border p-4 text-sm"><p>{error}</p>
      <p>Workspace management requires the latest database migrations. Existing snapshot history remains available below.</p></div>}
    {(view === "accounts" || !items.length) && <WorkspaceManager key={`manager:${selectedId}`} selected={selected} onSaved={saved} />}
    {selected ? <div id="workspace-view" tabIndex={-1} key={`view:${selected.id}:${selected.handle}:${view}`}>
      {view === "overview" && <OverviewPanel workspace={selected} />}
      {view === "upload" && <ExportWorkspace workspace={selected} />}
      {(view === "followers" || view === "following") && <RelationshipPanel workspace={selected} initialCategory={view} />}
      {(view === "history" || view === "changes") && <SnapshotHistory revision={0} workspaceId={selected.id} mode={view} />}
      {view === "growth" && <GrowthPanel workspace={selected} />}
      {view === "reports" && <ReportPanel workspace={selected} />}
      {view === "privacy" && <PrivacyPanel workspace={selected} onDeleted={deleted} />}
    </div> : error ? <ExportWorkspace /> :
      <p className="py-8 text-sm text-muted">Create an Instagram account workspace to organize your first export. Each account keeps an independent history.</p>}
    </div></div>;
}
