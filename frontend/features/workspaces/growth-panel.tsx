"use client";
import { lazy, Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { SavedSnapshot } from "./use-workspace-snapshots";
import type { Workspace } from "./workspace-manager";

const Chart = lazy(() => import("@/features/dashboard/saved-growth-chart"));
type Point = SavedSnapshot & { new_followers: number | null; lost_followers: number | null; net_growth: number | null };
type Page = { total: number; points: Point[] };

export function GrowthPanel({ workspace }: { workspace: Workspace }) {
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<Page>();
  const [metric, setMetric] = useState("follower_count");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    authenticatedApiRequest<Page>(`/api/v1/workspaces/${workspace.id}/growth?limit=30&offset=${offset}`, { signal: controller.signal, timeoutMs: 60000 })
      .then(result => { if (!controller.signal.aborted) { setData(result); setError(""); } })
      .catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Growth unavailable."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [workspace.id, offset]);
  const points = (data?.points ?? []).map(point => ({ ...point, reciprocity: point.following_count ? 100 * point.mutual_count / point.following_count : 0 }));
  function move(delta: number) { setLoading(true); setOffset(value => value + delta); }
  return <section aria-labelledby="growth-heading" className="space-y-5">
    <div><h2 id="growth-heading" className="text-xl font-semibold">Growth analytics</h2><p className="mt-2 text-sm text-muted">Observed exports for @{workspace.handle}. Each page contains up to 30 snapshots; its first point retains the comparison with the previous page’s final snapshot.</p></div>
    {loading && <p role="status">Loading growth…</p>}{error && <p role="alert">{error}</p>}
    {!loading && !points.length && !error && <p>Save your first snapshot to establish a baseline.</p>}
    {data?.total === 1 && <p className="text-sm text-muted">Baseline saved. A later export is needed to measure growth.</p>}
    <label className="block space-y-1 text-sm">Growth metric<select aria-label="Observed growth metric" value={metric} onChange={event => setMetric(event.target.value)} className="block w-full max-w-sm rounded-md border border-border bg-surface p-2">{["follower_count", "following_count", "mutual_count", "reciprocity", "net_growth", "new_followers", "lost_followers"].map(value => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
    {points.length > 0 && <div className="h-72 min-w-0"><Suspense fallback={<p role="status">Loading chart…</p>}><Chart points={points} metric={metric} /></Suspense></div>}
    <p className="text-xs text-muted">Missing accounts are not definitive unfollow events. Equal-date snapshots have no change interval; zero follower baselines have no percentage growth.</p>
    <details><summary className="cursor-pointer text-sm">Accessible chart data</summary><div className="overflow-x-auto"><table className="mt-3 w-full text-left text-sm"><thead><tr>{["Export date", "Followers", "Following", "Mutual", "New followers", "Absent followers", "Net growth"].map(label => <th scope="col" key={label} className="p-2">{label}</th>)}</tr></thead><tbody>{points.map(point => <tr key={point.id} className="border-t border-border">{[point.export_date, point.follower_count, point.following_count, point.mutual_count, point.new_followers, point.lost_followers, point.net_growth].map((value, index) => <td key={index} className="p-2">{value ?? "Unavailable"}</td>)}</tr>)}</tbody></table></div></details>
    <div className="flex flex-wrap items-center gap-3"><p className="mr-auto text-xs text-muted">{data?.total ?? 0} saved snapshots · Page {offset / 30 + 1}</p><Button variant="outline" disabled={!offset || loading} onClick={() => move(-30)}>Previous growth page</Button><Button variant="outline" disabled={!data || offset + 30 >= data.total || loading} onClick={() => move(30)}>Next growth page</Button></div>
  </section>;
}
