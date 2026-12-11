"use client";
import { useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import { SnapshotHistory } from "./snapshot-history";
import { withUploadProgress } from "@/lib/upload-request";
type Account = {
    username: string;
    url: string;
    category: string;
    timestamp: number | null;
};
const metrics = {
    followers: "Followers", following: "Following", mutual: "Mutual followers",
    not_following_back: "Not following back", followers_only: "Followers not followed back",
    reciprocity: "Following reciprocity", mutual_percentage: "Mutual share of unique accounts",
    valid: "Valid records", duplicates: "Duplicates removed", invalid: "Invalid records",
};
type Result = Record<keyof typeof metrics, number> & {
    accounts: Account[];
};
export function ExportWorkspace({ workspace }: { workspace?: { id: string; handle: string } } = {}) {
    const [account, setAccount] = useState(workspace?.handle ?? "");
    const [exportDate, setExportDate] = useState("");
    const [consent, setConsent] = useState(false);
    const [saved, setSaved] = useState(false);
    const [revision, setRevision] = useState(0);
    const [files, select] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState("");
    const [result, setResult] = useState<Result>();
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("");
    const [reverse, setReverse] = useState(false);
    const [page, setPage] = useState(0);
    const input = useRef<HTMLInputElement>(null);
    function choose(list: File[]) {
        setSaved(false);
        setConsent(false);
        select(list);
        setError("");
        setResult(undefined);
        setPage(0);
        setFilter("");
        setSearch("");
    }
    async function process(save = false) {
        setProgress(0);
        setBusy(true);
        setError("");
        try {
            const zip = files.length === 1 && /\.zip$/i.test(files[0].name);
            if (!zip && !files.every(f => /\.json$/i.test(f.name))) {
                throw new Error("Choose one ZIP or a set of relationship JSON files.");
            }
            if (files.reduce((n, f) => n + f.size, 0) > 8 * 1024 * 1024) {
                throw new Error("Choose a relationship-only export under 8 MiB.");
            }
            const body = zip ? files[0] : JSON.stringify(await Promise.all(files.map(async (f) => ({
                name: f.name, content: await f.text(),
            }))));
            const endpoint = save ? "/api/v1/snapshots" : "/api/v1/exports/process";
            const value = await authenticatedApiRequest<Result>(endpoint, {
                method: "POST", body, headers: { "Content-Type": zip ? "application/zip" : "application/json", ...(save ? { "X-Instagram-Account": account.trim().toLowerCase(), "X-Export-Date": exportDate, ...(workspace ? { "X-Instagram-Workspace": workspace.id } : {}) } : {}) },
                timeoutMs: 60000,
            }, withUploadProgress(setProgress));
            if (save) {
                setSaved(true);
                setRevision(v => v + 1);
            }
            else {
                setResult(value);
            }
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Processing failed.");
        }
        finally {
            setBusy(false);
        }
    }
    const rows = useMemo(() => {
        const matches = (result?.accounts ?? []).filter(a => (!filter || a.category === filter)
            && a.username.toLowerCase().includes(search.toLowerCase()));
        return reverse ? matches.reverse() : matches;
    }, [result, search, filter, reverse]);
    return <><Card>
    <CardHeader><CardTitle>Instagram export analysis</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted">In Meta Accounts Center, choose Your information and permissions → Export your information. Select Followers and following, JSON, and All time. Files are processed for this request only.</p>
      <div className="rounded-lg border border-dashed border-border p-5" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!busy)
        choose(Array.from(e.dataTransfer.files)); }}>
        <p>Drop one ZIP or all relationship JSON files here.</p>
        <input ref={input} type="file" multiple accept=".json,.zip" aria-label="Instagram export files" className="sr-only" disabled={busy} onChange={e => { choose(Array.from(e.target.files ?? [])); e.target.value = ""; }}/>
        <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>Browse files</Button>
      </div>
      {files.length > 0 && <ul className="text-sm break-all">{files.map((f, i) => <li key={i}>{f.name} · {Math.ceil(f.size / 1024)} KiB</li>)}</ul>}
      <div className="flex gap-2"><Button disabled={!files.length || busy} onClick={() => void process()}>Analyze export</Button>
        {!!files.length && <Button variant="outline" disabled={busy} onClick={() => choose([])}>Reset</Button>}</div>
      {busy && <p role="status">{progress === 100 ? "Processing export…" : `Uploading · ${progress}%`}</p>}{error && <p role="alert">{error}</p>}
      {result && <section aria-label="Export results" className="space-y-4">
        <h2 className="font-semibold">Export results</h2>
        {result.invalid > 0 && <p role="status">{result.invalid} invalid records were excluded.</p>}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">{(Object.keys(metrics) as (keyof typeof metrics)[]).map(k => <div className="rounded-lg border border-border p-3" key={k}><dt className="text-xs text-muted">{metrics[k]}</dt>
          <dd className="text-xl">{result[k]}{["reciprocity", "mutual_percentage"].includes(k) ? "%" : ""}</dd></div>)}</dl>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <Input aria-label="Search accounts" placeholder="Search username" value={search} onChange={event => { setSearch(event.target.value); setPage(0); }}/>
          <select aria-label="Relationship category" className="h-9 min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" value={filter} onChange={event => { setFilter(event.target.value); setPage(0); }}>
            <option value="">All relationships</option>
            {["Mutual", "Not following back", "Followers not followed back"].map(category => (<option key={category}>{category}</option>))}
          </select>
          <Button variant="outline" onClick={() => { setReverse(!reverse); setPage(0); }}>
            Username {reverse ? "Z to A" : "A to Z"}
          </Button>
        </div>
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="block w-full text-left text-sm sm:table sm:table-fixed">
            <caption className="sr-only">Accounts in your Instagram export</caption>
            <thead className="hidden border-b border-border bg-surface-elevated sm:table-header-group">
              <tr>
                <th scope="col" className="w-[36%] px-5 py-3 text-xs font-medium text-muted">Username</th>
                <th scope="col" className="w-[36%] px-5 py-3 text-xs font-medium text-muted">Relationship</th>
                <th scope="col" className="px-5 py-3 text-right text-xs font-medium text-muted">Relationship date (UTC)</th>
              </tr>
            </thead>
            <tbody className="block divide-y divide-border sm:table-row-group">
              {rows.slice(page * 25, (page + 1) * 25).map(account => (<tr key={account.username} className="block space-y-3 p-4 transition-colors hover:bg-surface-elevated/50 sm:table-row sm:space-y-0 sm:p-0">
                  <td className="block sm:table-cell sm:px-5 sm:py-4">
                    <a className="inline-block max-w-full break-all rounded-sm font-medium text-foreground underline-offset-4 hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" href={account.url} target="_blank" rel="noreferrer">
                      {account.username}
                    </a>
                  </td>
                  <td className="block sm:table-cell sm:px-5 sm:py-4">
                    <Badge variant={account.category === "Mutual" ? "success" : account.category === "Not following back" ? "warning" : "accent"} className="max-w-full whitespace-normal">
                      {account.category}
                    </Badge>
                  </td>
                  <td className="block text-xs tabular-nums text-muted sm:table-cell sm:px-5 sm:py-4 sm:text-right">
                    <span className="mr-2 sm:hidden">Relationship date (UTC)</span>
                    {account.timestamp === null ? "Unavailable" : (<time dateTime={new Date(account.timestamp * 1000).toISOString()}>
                        {new Date(account.timestamp * 1000).toISOString().slice(0, 10)}
                      </time>)}
                  </td>
                </tr>))}
              {rows.length === 0 && (<tr className="block sm:table-row">
                  <td colSpan={3} className="block px-5 py-10 text-center text-muted sm:table-cell">
                    No accounts match your search and filter.
                  </td>
                </tr>)}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted" role="status">
            {rows.length} matching accounts
            {rows.length > 0 && <span className="ml-2">? {page * 25 + 1}?{Math.min((page + 1) * 25, rows.length)} shown</span>}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" disabled={(page + 1) * 25 >= rows.length} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
        <div className="space-y-3 rounded-lg border border-border p-4">
          <h3 className="font-semibold">Save this export as a snapshot</h3>
          <p className="text-sm text-muted">Confirm the Instagram account and export date. Relationship dates do not identify the export date. Saving retains usernames and relationship dates in your account until deletion.</p>
          <Input aria-label="Instagram account" placeholder="Instagram account handle" value={account} readOnly={Boolean(workspace)} onChange={e => setAccount(e.target.value)}/>
          <Input aria-label="Export date" type="date" value={exportDate} onChange={e => setExportDate(e.target.value)}/>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>I confirm the account, date and completeness, and want to store this snapshot.</label>
          <Button disabled={busy || saved || !consent || !exportDate || !/^[a-zA-Z0-9._]{1,30}$/.test(account)} onClick={() => void process(true)}>Save snapshot</Button>
          {saved && <p role="status">Snapshot saved.</p>}
        </div>
      </section>}
    </CardContent></Card><SnapshotHistory revision={revision} workspaceId={workspace?.id}/></>;
}
