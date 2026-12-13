"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import { useWorkspaceSnapshots } from "./use-workspace-snapshots";
import type { Workspace } from "./workspace-manager";

type Row = { username: string; relationship_timestamp: number | null; category: string };
const categories = [["followers", "Followers"], ["following", "Following"], ["mutual", "Mutual followers"], ["not_following_back", "Not following back"], ["followers_only", "Followers not followed back"]];

export function RelationshipPanel({ workspace, initialCategory }: { workspace: Workspace; initialCategory: string }) {
  const history = useWorkspaceSnapshots(workspace.id);
  const [snapshot, setSnapshot] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("asc");
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const selected = snapshot || history.items.at(-1)?.id || "";
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ category, search, order, limit: "25", offset: String(offset), ...(since ? { since } : {}), ...(until ? { until } : {}) });
    const timer = setTimeout(() => {
      setLoading(true);
      authenticatedApiRequest<{ records: Row[]; total: number }>(`/api/v1/workspaces/${workspace.id}/snapshots/${selected}/relationships?${params}`, { signal: controller.signal, timeoutMs: 60000 })
        .then(result => { if (!controller.signal.aborted) { setRows(result.records); setTotal(result.total); setError(""); } })
        .catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Relationships unavailable."); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [workspace.id, selected, category, search, order, offset, since, until]);
  function changed(action: () => void) { action(); setOffset(0); setRows([]); }
  return <section aria-labelledby="relationships-heading" className="space-y-5">
    <div><h2 id="relationships-heading" className="text-xl font-semibold">{categories.find(([key]) => key === category)?.[1]}</h2><p className="mt-1 text-sm text-muted">Observed relationships from a saved export for @{workspace.handle}.</p></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <label className="space-y-1 text-sm">Snapshot<select aria-label="Relationship snapshot" value={selected} onChange={event => changed(() => setSnapshot(event.target.value))} className="w-full rounded-md border border-border bg-surface p-2"><option value="">Select snapshot</option>{history.items.map(item => <option key={item.id} value={item.id}>{item.export_date} · {item.id.slice(0, 6)}</option>)}</select></label>
      <label className="space-y-1 text-sm">Relationship category<select aria-label="Relationship category" value={category} onChange={event => changed(() => setCategory(event.target.value))} className="w-full rounded-md border border-border bg-surface p-2">{categories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className="space-y-1 text-sm">Username search<Input aria-label="Relationship username search" value={search} maxLength={30} onChange={event => changed(() => setSearch(event.target.value))} /></label>
      <label className="space-y-1 text-sm">Sort<select aria-label="Relationship sort" value={order} onChange={event => changed(() => setOrder(event.target.value))} className="w-full rounded-md border border-border bg-surface p-2"><option value="asc">Username A–Z</option><option value="desc">Username Z–A</option></select></label>
      <label className="space-y-1 text-sm">Timestamp from (Unix seconds)<Input aria-label="Relationship timestamp from" type="number" min="0" value={since} onChange={event => changed(() => setSince(event.target.value))} /></label>
      <label className="space-y-1 text-sm">Timestamp to (Unix seconds)<Input aria-label="Relationship timestamp to" type="number" min="0" value={until} onChange={event => changed(() => setUntil(event.target.value))} /></label>
    </div>
    <div className="flex flex-wrap gap-2"><Button variant="ghost" disabled={!history.offset || history.loading} onClick={() => { setSnapshot(""); history.previous(); }}>Previous snapshot options</Button><Button variant="ghost" disabled={history.items.length < 100 || history.loading} onClick={() => { setSnapshot(""); history.next(); }}>Next snapshot options</Button></div>
    {(loading || history.loading) && <p role="status">Loading relationships…</p>}
    {(error || history.error) && <p role="alert">{error || history.error}</p>}
    {!selected && !history.loading && <p className="text-sm text-muted">Save an export to view its relationships.</p>}
    <div className="overflow-x-auto rounded-md border border-border"><table className="w-full text-left text-sm"><caption className="sr-only">Saved relationships for the selected snapshot</caption><thead className="bg-surface-elevated text-muted"><tr><th scope="col" className="p-3 font-medium">Username</th><th scope="col" className="p-3 font-medium">Category</th><th scope="col" className="p-3 font-medium">Relationship date (UTC)</th></tr></thead><tbody>{rows.map(row => <tr key={row.username} className="border-t border-border"><td className="p-3 font-medium"><a href={`https://www.instagram.com/${encodeURIComponent(row.username)}/`} target="_blank" rel="noreferrer noopener">{row.username}</a></td><td className="p-3">{categories.find(([key]) => key === row.category)?.[1] ?? row.category}</td><td className="whitespace-nowrap p-3">{row.relationship_timestamp === null ? "Unavailable" : new Date(row.relationship_timestamp * 1000).toISOString().slice(0, 10)}</td></tr>)}</tbody></table></div>
    {!rows.length && selected && !loading && !error && <p className="text-sm text-muted">No relationships match these filters.</p>}
    <div className="flex flex-wrap items-center gap-3"><p className="mr-auto text-xs text-muted">{total} matching records{rows.length ? ` · ${offset + 1}–${offset + rows.length}` : ""}</p><Button variant="outline" disabled={!offset || loading} onClick={() => setOffset(value => value - 25)}>Previous records</Button><Button variant="outline" disabled={offset + 25 >= total || loading} onClick={() => setOffset(value => value + 25)}>Next records</Button></div>
  </section>;
}
