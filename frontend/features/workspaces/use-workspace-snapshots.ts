"use client";
import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";

export type SavedSnapshot = {
  id: string; dataset_id: string; export_date: string; uploaded_at: string;
  follower_count: number; following_count: number; mutual_count: number;
  parser_version: string; warnings: string[];
};

export function useWorkspaceSnapshots(workspaceId: string) {
  const [items, setItems] = useState<SavedSnapshot[]>([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    authenticatedApiRequest<SavedSnapshot[]>(`/api/v1/snapshots?workspace=${workspaceId}&limit=100&offset=${offset}`, { signal: controller.signal, timeoutMs: 60000 })
      .then(rows => { if (!controller.signal.aborted) { setItems(rows); setError(""); } })
      .catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Snapshots unavailable."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [workspaceId, offset]);
  function move(delta: number) { setLoading(true); setOffset(value => Math.max(0, value + delta)); }
  return { items, offset, loading, error, previous: () => move(-100), next: () => move(100) };
}
