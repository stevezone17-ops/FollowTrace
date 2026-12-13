"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { ApiDownload } from "@/lib/api-client";
import { useWorkspaceSnapshots } from "./use-workspace-snapshots";
import type { Workspace } from "./workspace-manager";

const categories = [
  ["followers", "Followers"], ["following", "Following"], ["mutual", "Mutual followers"],
  ["not_following_back", "Not following back"], ["followers_only", "Followers not followed back"],
  ["new_followers", "New followers"], ["lost_followers", "Possible unfollowers"],
  ["retained_followers", "Retained followers"], ["new_following", "New following"],
  ["no_longer_followed", "No longer followed"], ["newly_mutual", "Newly mutual"],
  ["no_longer_mutual", "No longer mutual"], ["snapshot_summaries", "Snapshot summaries"],
  ["growth", "Growth analytics"], ["relationship_changes", "All relationship changes"],
];
const snapshots = new Set(categories.slice(0, 5).map(([key]) => key));
const summary = new Set(["snapshot_summaries", "growth"]);
const selectStyle = "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm";

export function ReportPanel({ workspace }: { workspace: Workspace }) {
  const history = useWorkspaceSnapshots(workspace.id);
  const [category, setCategory] = useState("followers");
  const [format, setFormat] = useState("csv");
  const [snapshotId, setSnapshotId] = useState("");
  const [earlierId, setEarlierId] = useState("");
  const [laterId, setLaterId] = useState("");
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("asc");
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const comparison = !snapshots.has(category) && !summary.has(category);
  const valid = summary.has(category) || (comparison ? earlierId && laterId && earlierId !== laterId : snapshotId);
  async function download(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const body = {
        category, format, order, ...(!summary.has(category) ? { search } : {}),
        ...(snapshots.has(category) ? { snapshot_id: snapshotId, since: since ? Number(since) : null, until: until ? Number(until) : null } : {}),
        ...(comparison ? { earlier_id: earlierId, later_id: laterId } : {}),
      };
      const download = await authenticatedApiRequest<ApiDownload>(`/api/v1/workspaces/${workspace.id}/reports`, {
        method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
        responseType: "download", timeoutMs: 120000,
      });
      const objectUrl = URL.createObjectURL(download.blob);
      const anchor = document.createElement("a");
      const dates = (summary.has(category) ? [] : comparison ? [earlierId, laterId] : [snapshotId]).map(id => history.items.find(item => item.id === id)?.export_date).filter(Boolean);
      anchor.href = objectUrl; anchor.download = download.filename ?? `followtrace_${category}${dates.length ? "_" + dates.join("_") : ""}.${format}`;
      anchor.click(); setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setMessage("Report downloaded. Keep downloaded files private; deleting server data does not remove local downloads.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Report could not be generated."); }
    finally { setBusy(false); }
  }
  function selection(label: string, value: string, change: (value: string) => void) {
    return <label className="block space-y-1 text-sm">{label}<select className={selectStyle} aria-label={label} value={value} onChange={event => change(event.target.value)}>
      <option value="">Select snapshot</option>{history.items.map(item => <option key={item.id} value={item.id}>{item.export_date} · {item.follower_count} followers · {item.id.slice(0, 6)}</option>)}
    </select></label>;
  }
  return <section className="space-y-5" aria-labelledby="reports-heading">
    <div><h2 id="reports-heading" className="text-xl font-semibold">Reports</h2><p className="mt-1 text-sm text-muted">Download private analytics for @{workspace.handle}. All matching records are included, beyond the preview page.</p></div>
    {history.loading && <p role="status">Loading saved snapshots…</p>}
    {history.error && <p role="alert">{history.error}</p>}
    {!history.items.length && !history.loading && <p className="text-sm text-muted">Save a snapshot before exporting relationship reports. Summary reports can be empty.</p>}
    <form onSubmit={event => void download(event)} className="max-w-2xl space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm">Report category<select aria-label="Report category" className={selectStyle} value={category} onChange={event => setCategory(event.target.value)}>{categories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="space-y-1 text-sm">Format<select aria-label="Report format" className={selectStyle} value={format} onChange={event => setFormat(event.target.value)}><option value="csv">CSV spreadsheet</option><option value="json">JSON data</option></select></label></div>
      {snapshots.has(category) && selection("Report snapshot", snapshotId, setSnapshotId)}
      {comparison && <div className="grid gap-4 sm:grid-cols-2">{selection("Report earlier snapshot", earlierId, setEarlierId)}{selection("Report later snapshot", laterId, setLaterId)}</div>}
      <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!history.offset || history.loading} onClick={history.previous}>Previous snapshot options</Button><Button variant="outline" disabled={history.items.length < 100 || history.loading} onClick={history.next}>Next snapshot options</Button></div>
      {!summary.has(category) && <label className="block space-y-1 text-sm">Username search<Input aria-label="Report username search" maxLength={30} pattern="[a-zA-Z0-9._]*" value={search} onChange={event => setSearch(event.target.value)} /></label>}
      <label className="block space-y-1 text-sm">Sort order<select aria-label="Report sort order" className={selectStyle} value={order} onChange={event => setOrder(event.target.value)}><option value="asc">Ascending</option><option value="desc">Descending</option></select></label>
      {snapshots.has(category) && <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm">Relationship timestamp from (Unix seconds)<Input aria-label="Report timestamp from" type="number" min="0" max="253402300799" value={since} onChange={event => setSince(event.target.value)} /></label><label className="space-y-1 text-sm">Relationship timestamp to (Unix seconds)<Input aria-label="Report timestamp to" type="number" min="0" max="253402300799" value={until} onChange={event => setUntil(event.target.value)} /></label></div>}
      <p className="text-xs text-muted">Possible unfollowers are absent from a later export. Deactivation, deletion, username changes and incomplete exports can cause the same result. Exact unfollow times are unknown.</p>
      <Button type="submit" disabled={!valid || busy || history.loading}>{busy ? "Generating report…" : "Download report"}</Button>
    </form>
    {error && <p role="alert" className="text-sm">{error}</p>}{message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}
