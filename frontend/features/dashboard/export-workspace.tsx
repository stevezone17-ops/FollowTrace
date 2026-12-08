"use client";

import { useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authenticatedApiRequest } from "@/lib/authenticated-api";

import { withUploadProgress } from "@/lib/upload-request";

type Account = { username: string; url: string; category: string; timestamp: number | null };
const metrics = {
  followers: "Followers", following: "Following", mutual: "Mutual followers",
  not_following_back: "Not following back", followers_only: "Followers not followed back",
  reciprocity: "Following reciprocity", mutual_percentage: "Mutual share of unique accounts",
  valid: "Valid records", duplicates: "Duplicates removed", invalid: "Invalid records",
};
type Result = Record<keyof typeof metrics, number> & { accounts: Account[] };

export function ExportWorkspace() {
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
    select(list); setError(""); setResult(undefined); setPage(0); setFilter(""); setSearch("");
  }
  async function process() {
    setProgress(0); setBusy(true); setError("");
    try {
      const zip = files.length === 1 && /\.zip$/i.test(files[0].name);
      if (!zip && !files.every(f => /\.json$/i.test(f.name))) {
        throw new Error("Choose one ZIP or a set of relationship JSON files.");
      }
      if (files.reduce((n, f) => n + f.size, 0) > 8 * 1024 * 1024) {
        throw new Error("Choose a relationship-only export under 8 MiB.");
      }
      const body = zip ? files[0] : JSON.stringify(await Promise.all(files.map(async f => ({
        name: f.name, content: await f.text(),
      }))));
      setResult(await authenticatedApiRequest<Result>("/api/v1/exports/process", {
        method: "POST", body, headers: { "Content-Type": zip ? "application/zip" : "application/json" },
        timeoutMs: 60000,
      }, withUploadProgress(setProgress)));
    } catch (e) { setError(e instanceof Error ? e.message : "Processing failed."); }
    finally { setBusy(false); }
  }
  const rows = useMemo(() => {
    const matches = (result?.accounts ?? []).filter(a => (!filter || a.category === filter)
      && a.username.toLowerCase().includes(search.toLowerCase()));
    return reverse ? matches.reverse() : matches;
  }, [result, search, filter, reverse]);
  return <Card>
    <CardHeader><CardTitle>Instagram export analysis</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted">In Meta Accounts Center, choose Your information and permissions → Export your information. Select Followers and following, JSON, and All time. Files are processed for this request only.</p>
      <div className="rounded-lg border border-dashed border-border p-5" onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); if (!busy) choose(Array.from(e.dataTransfer.files)); }}>
        <p>Drop one ZIP or all relationship JSON files here.</p>
        <input ref={input} type="file" multiple accept=".json,.zip" aria-label="Instagram export files" className="sr-only" disabled={busy}
          onChange={e => { choose(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
        <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>Browse files</Button>
      </div>
      {files.length > 0 && <ul className="text-sm break-all">{files.map((f,i) => <li key={i}>{f.name} · {Math.ceil(f.size/1024)} KiB</li>)}</ul>}
      <div className="flex gap-2"><Button disabled={!files.length || busy} onClick={process}>Analyze export</Button>
        {!!files.length && <Button variant="outline" disabled={busy} onClick={() => choose([])}>Reset</Button>}</div>
      {busy && <p role="status">{progress === 100 ? "Processing export…" : `Uploading · ${progress}%`}</p>}{error && <p role="alert">{error}</p>}
      {result && <section aria-label="Export results" className="space-y-4">
        <h2 className="font-semibold">Export results</h2>
        {result.invalid > 0 && <p role="status">{result.invalid} invalid records were excluded.</p>}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">{(Object.keys(metrics) as (keyof typeof metrics)[]).map(k =>
          <div className="rounded-lg border border-border p-3" key={k}><dt className="text-xs text-muted">{metrics[k]}</dt>
          <dd className="text-xl">{result[k]}{["reciprocity","mutual_percentage"].includes(k) ? "%" : ""}</dd></div>)}</dl>
        <div className="flex flex-wrap gap-2"><Input aria-label="Search accounts" placeholder="Search username" value={search}
          onChange={e => { setSearch(e.target.value); setPage(0); }} />
          <select aria-label="Relationship category" className="bg-background" value={filter} onChange={e => {setFilter(e.target.value); setPage(0);}}>
            <option value="">All relationships</option>{["Mutual","Not following back","Followers not followed back"].map(c=><option key={c}>{c}</option>)}</select>
          <Button variant="outline" onClick={()=>{setReverse(!reverse);setPage(0);}}>Username {reverse ? "Z–A" : "A–Z"}</Button></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Username</th><th>Relationship</th><th>Relationship date (UTC)</th></tr></thead>
          <tbody>{rows.slice(page*25,(page+1)*25).map(a=><tr key={a.username}><td><a href={a.url} target="_blank" rel="noreferrer">{a.username}</a></td><td>{a.category}</td>
          <td>{a.timestamp === null ? "Unavailable" : new Date(a.timestamp*1000).toISOString().slice(0,10)}</td></tr>)}</tbody></table></div>
        <p>{rows.length} matching accounts</p><div className="flex gap-2"><Button variant="outline" disabled={!page} onClick={()=>setPage(page-1)}>Previous</Button>
          <Button variant="outline" disabled={(page+1)*25>=rows.length} onClick={()=>setPage(page+1)}>Next</Button></div>
      </section>}
    </CardContent></Card>;
}
