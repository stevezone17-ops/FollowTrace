"use client";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
const Chart = lazy(() => import("./saved-growth-chart"));
type Snapshot = {
    new_followers?: number | null;
    lost_followers?: number | null;
    id: string;
    dataset_id: string;
    export_date: string;
    uploaded_at: string;
    follower_count: number;
    following_count: number;
    mutual_count: number;
    warnings: string[];
    instagram_datasets: {
        handle: string;
    };
};
type Comparison = {
    counts: Record<string, number>;
    records: string[];
    total: number;
    warnings: string[];
    total_relationship_changes: number; net_follower_growth: number;
    net_following_growth: number;
    follower_growth_percentage: number | null;
    retention_percentage: number | null;
    reciprocity_change: number;
    from_date: string;
    to_date: string;
};
const categories = ["new_followers", "lost_followers", "retained_followers", "new_following",
    "no_longer_followed", "newly_mutual", "no_longer_mutual", "new_non_mutual", "resolved_non_mutual", "new_followers_only", "resolved_followers_only"];
export function SnapshotHistory({ revision, workspaceId, mode = "all" }: {
    revision: number;
    workspaceId?: string;
    mode?: "all" | "history" | "changes" | "growth";
}) {
    const [items, setItems] = useState<Snapshot[]>([]);
    const [offset, setOffset] = useState(0);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [oldId, setOld] = useState("");
    const [newId, setNew] = useState("");
    const [category, setCategory] = useState("lost_followers");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(0);
    const [comparison, setComparison] = useState<Comparison>();
    const [pendingDelete, setPendingDelete] = useState("");
    const deleteDialog = useRef<HTMLDialogElement>(null);
    const cancelDelete = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (pendingDelete) { deleteDialog.current?.showModal(); cancelDelete.current?.focus(); }
        else deleteDialog.current?.close();
    }, [pendingDelete]);
    const [points, setPoints] = useState<Snapshot[]>([]);
    const [detail, setDetail] = useState<{
        records: {
            username: string;
            direction: string;
        }[];
    }>();
    const [metric, setMetric] = useState("follower_count");
    const load = useCallback(() => authenticatedApiRequest<Snapshot[]>(`/api/v1/snapshots?limit=50&offset=${offset}${workspaceId ? `&workspace=${encodeURIComponent(workspaceId)}` : ""}`, { timeoutMs: 60000 }), [offset, workspaceId]);
    useEffect(() => {
        let active = true;
        load().then(data => {
            if (active) {
                setItems(data);
                setError("");
            }
        }).catch(error => {
            if (active)
                setError(error instanceof Error ? error.message : "History unavailable.");
        }).finally(() => { if (active)
            setLoading(false); });
        return () => { active = false; };
    }, [load, revision]);
    async function compare() {
        setLoading(true);
        try {
            const params = new URLSearchParams({ earlier: oldId, later: newId, category, search, offset: String(page * 25) });
            setComparison(await authenticatedApiRequest<Comparison>("/api/v1/snapshots/compare?" + params, { timeoutMs: 60000 }));
            setError("");
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Comparison unavailable.");
        }
        finally {
            setLoading(false);
        }
    }
    async function remove() {
        setLoading(true);
        try {
            await authenticatedApiRequest("/api/v1/snapshots/" + pendingDelete, { method: "DELETE" });
            setPendingDelete("");
            setComparison(undefined);
            setPoints([]);
            setDetail(undefined);
            setItems(await load());
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Deletion failed.");
        }
        finally {
            setLoading(false);
        }
    }
    async function view(item: Snapshot) {
        try {
            setDetail(await authenticatedApiRequest("/api/v1/snapshots/" + item.id, { timeoutMs: 60000 }));
            setPoints(await authenticatedApiRequest<Snapshot[]>("/api/v1/snapshots/growth?account=" + encodeURIComponent(item.instagram_datasets.handle), { timeoutMs: 60000 }));
            setError("");
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Details unavailable.");
        }
    }
    const chart = points.map((point, index) => ({
        ...point,
        reciprocity: point.following_count ? 100 * point.mutual_count / point.following_count : 0,
        net_growth: index && point.export_date !== points[index - 1].export_date ? point.follower_count - points[index - 1].follower_count : null,
    }));
    return <Card><CardHeader><h2 className="text-base font-semibold tracking-tight text-foreground">{mode === "changes" ? "Relationship changes" : mode === "growth" ? "Growth analytics" : "Snapshot history"}</h2></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted">Saved snapshots retain usernames and relationship dates in your account. Raw exports are discarded after processing. Lost followers describe absence between export dates.</p>
      {loading && <p role="status">Loading history…</p>}
      {error && <p role="alert">{error}</p>}
      {!items.length && !loading && !error && <p>Analyze an export, confirm its account and date, then save your first snapshot.</p>}
      {(mode === "all" || mode === "history") && <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr>
        {["Account", "Export date", "Uploaded", "Followers", "Following", "Mutual", "Reciprocity", "Actions"].map(t => <th key={t} className="p-3">{t}</th>)}
      </tr></thead><tbody>{items.map(item => <tr key={item.id} className="border-t border-border">
        <td className="p-3">{item.instagram_datasets.handle}</td><td className="p-3 whitespace-nowrap">{item.export_date}</td>
        <td className="p-3 whitespace-nowrap">{item.uploaded_at.slice(0, 10)}</td>
        <td className="p-3">{item.follower_count}</td><td className="p-3">{item.following_count}</td><td className="p-3">{item.mutual_count}</td>
        <td className="p-3">{item.following_count ? (100 * item.mutual_count / item.following_count).toFixed(2) : 0}%</td>
        <td className="p-3"><Button variant="outline" onClick={() => void view(item)}>View details</Button>
          <Button variant="ghost" onClick={() => setPendingDelete(item.id)}>Delete</Button>
          {item.warnings.map(w => <p key={w} className="text-xs text-muted">{w}</p>)}</td>
      </tr>)}</tbody></table></div>}
      {mode === "growth" && <label className="block space-y-2 text-sm">Load growth for this account<select aria-label="Growth snapshot" className="w-full rounded-md border border-border bg-surface p-2" defaultValue="" onChange={event => { const item = items.find(row => row.id === event.target.value); if (item) void view(item); }}><option value="">Choose a saved snapshot</option>{items.map(item => <option key={item.id} value={item.id}>{item.export_date}</option>)}</select></label>}
      <div className="flex gap-2"><Button disabled={!offset || loading} onClick={() => setOffset(offset - 50)}>Previous snapshots</Button>
        <Button disabled={items.length < 50 || loading} onClick={() => setOffset(offset + 50)}>Next snapshots</Button></div>
      <dialog ref={deleteDialog} role="alertdialog" aria-label="Delete snapshot" onCancel={event => { if (loading) event.preventDefault(); else setPendingDelete(""); }} className="m-auto max-w-lg rounded-lg border border-border bg-surface p-5 text-foreground backdrop:bg-black/50">
        <p>Permanently delete this saved snapshot and its relationship records?</p>
        <Button disabled={loading} onClick={() => void remove()}>Confirm deletion</Button>
        <Button ref={cancelDelete} variant="outline" disabled={loading} onClick={() => setPendingDelete("")}>Cancel</Button></dialog>
      {detail && (mode === "all" || mode === "history") && <details><summary>Snapshot relationship records (first 25)</summary>
        {detail.records.map(r => <p key={r.direction + r.username}>{r.username} · {r.direction}</p>)}</details>}
      {points.length > 0 && (mode === "all" || mode === "growth") && <section aria-label="Growth analytics" className="space-y-3">
        <h3 className="font-semibold">Observed growth</h3>
        {points.length === 1 && <p>Baseline saved. Another export is required to measure growth.</p>}
        <select aria-label="Growth metric" value={metric} onChange={e => setMetric(e.target.value)} className="bg-surface p-2">
          {["follower_count", "following_count", "mutual_count", "reciprocity", "net_growth", "new_followers", "lost_followers"].map(m => <option key={m} value={m}>{m.replaceAll("_", " ")}</option>)}
        </select>
        <div className="h-64 w-full"><Suspense fallback={<p role="status">Loading chart…</p>}><Chart points={chart} metric={metric} /></Suspense></div>
        <details><summary>Chart data</summary>{chart.map(p => <p key={p.id}>{p.export_date} · {p.follower_count} followers · {p.following_count} following · {p.mutual_count} mutual · {p.reciprocity.toFixed(2)}% reciprocity</p>)}</details>
      </section>}
      {items.length > 1 && (mode === "all" || mode === "changes") && <section aria-label="Historical comparison" className="space-y-3">
        <h3 className="font-semibold">Compare saved exports</h3>
        <div className="grid gap-3 sm:grid-cols-2">{[["Earlier snapshot", oldId, setOld], ["Later snapshot", newId, setNew]].map(([label, value, setter]) => <select key={String(label)} aria-label={String(label)} value={String(value)} className="bg-surface p-2" onChange={e => { (setter as (v: string) => void)(e.target.value); setComparison(undefined); setPage(0); }}>
            <option value="">Select {String(label).toLowerCase()}</option>{items.map(i => <option key={i.id} value={i.id}>{i.instagram_datasets.handle} · {i.export_date}</option>)}</select>)}</div>
        <select aria-label="Change category" className="bg-surface p-2" value={category} onChange={e => { setCategory(e.target.value); setPage(0); }}>{categories.map(c => <option key={c} value={c}>{c.replaceAll("_", " ")}</option>)}</select>
        <Input aria-label="Search changes" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Search changed accounts"/>
        <Button disabled={!oldId || !newId || oldId === newId || loading} onClick={() => void compare()}>Compare snapshots</Button>
        {comparison && <div className="space-y-3"><p>{comparison.from_date} to {comparison.to_date}</p>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">{Object.entries(comparison.counts).map(([k, v]) => <div key={k}><dt>{k.replaceAll("_", " ")}</dt><dd className="text-xl">{v}</dd></div>)}</dl>
          <p>Total relationship changes {comparison.total_relationship_changes} ? Net followers {comparison.net_follower_growth} · Net following {comparison.net_following_growth} · Growth {comparison.follower_growth_percentage === null ? "No baseline" : comparison.follower_growth_percentage + "%"} · Retention {comparison.retention_percentage === null ? "No baseline" : comparison.retention_percentage + "%"} · Reciprocity change {comparison.reciprocity_change} percentage points</p>
          {comparison.warnings.map(w => <p key={w} className="text-sm text-muted">{w}</p>)}
          <ul>{comparison.records.map(name => <li key={name}>{name}</li>)}</ul><p>{comparison.total} matching changes</p>
          <div className="flex gap-2"><Button disabled={!page} onClick={() => setPage(page - 1)}>Previous changes</Button><Button disabled={(page + 1) * 25 >= comparison.total} onClick={() => setPage(page + 1)}>Next changes</Button></div>
          <p className="text-xs text-muted">Choose Compare snapshots after changing filters or page.</p>
        </div>}
      </section>}
    </CardContent></Card>;
}
