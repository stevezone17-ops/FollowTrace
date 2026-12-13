"use client";
import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { SavedSnapshot } from "./use-workspace-snapshots";
import type { Workspace } from "./workspace-manager";

export function OverviewPanel({ workspace }: { workspace: Workspace }) {
  const [snapshot, setSnapshot] = useState<SavedSnapshot | null>();
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    authenticatedApiRequest<SavedSnapshot | null>(`/api/v1/workspaces/${workspace.id}/overview`, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setSnapshot(result); })
      .catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Overview unavailable."); });
    return () => controller.abort();
  }, [workspace.id]);
  return <section className="space-y-6" aria-labelledby="overview-heading">
    <div><p className="text-xs font-medium uppercase tracking-widest text-muted">Account overview</p><h2 id="overview-heading" className="mt-2 text-2xl font-semibold tracking-tight">{workspace.display_name || "@" + workspace.handle}</h2><p className="mt-2 text-sm text-muted">{snapshot ? `Latest saved export · ${snapshot.export_date}` : "Your history begins with a saved export."}</p></div>
    {error ? <p role="alert">{error}</p> : snapshot === undefined ? <div role="status" aria-busy="true" className="grid gap-3 sm:grid-cols-3">{[0, 1, 2].map(key => <div key={key} className="h-28 animate-pulse rounded-md bg-surface-elevated" />)}<span className="sr-only">Loading overview</span></div> : snapshot ? <>
      <dl className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3">{[["Followers", snapshot.follower_count], ["Following", snapshot.following_count], ["Mutual followers", snapshot.mutual_count], ["Not following back", snapshot.following_count - snapshot.mutual_count], ["Followers not followed back", snapshot.follower_count - snapshot.mutual_count], ["Following reciprocity", snapshot.following_count ? (100 * snapshot.mutual_count / snapshot.following_count).toFixed(2) + "%" : "0%"]].map(([label, value]) => <div key={label} className="bg-surface p-5"><dt className="text-xs text-muted">{label}</dt><dd className="mt-3 text-3xl font-medium tracking-tight tabular-nums">{value}</dd></div>)}</dl>
      <div className="border-l-2 border-border-strong pl-4 text-sm text-muted"><p>These counts describe your uploaded export, not live Instagram activity.</p>{snapshot.warnings.map(warning => <p key={warning} className="mt-2">{warning}</p>)}</div>
    </> : <div className="rounded-md border border-dashed border-border p-8"><h3 className="font-medium">No saved snapshots yet</h3><p className="mt-2 max-w-lg text-sm text-muted">Open Upload Export, choose the relationship JSON files or ZIP, and confirm the account and export date before saving. Your dashboard will use those observed records.</p></div>}
  </section>;
}
