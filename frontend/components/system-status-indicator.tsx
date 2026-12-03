"use client";

import { RefreshCw } from "lucide-react";
import { useBackendStatus } from "@/hooks/use-backend-status";
import { cn } from "@/lib/utils";

export function SystemStatusIndicator() {
  const { state, statusData, errorMessage, retry } = useBackendStatus();

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs">
      <span
        aria-hidden="true"
        className={cn(
          "h-2 w-2 rounded-full",
          state === "online" && "bg-emerald-500",
          state === "offline" && "bg-amber-500",
          state === "checking" && "bg-muted animate-pulse"
        )}
      />
      <span className="font-mono text-muted">
        {state === "checking" && "Checking API..."}
        {state === "online" &&
          `API Online · v${statusData?.version ?? "0.1.0"}`}
        {state === "offline" &&
          (errorMessage ?? "Backend unavailable (demo mode)")}
      </span>
      {state === "offline" && (
        <button
          type="button"
          onClick={retry}
          aria-label="Retry backend connection"
          title="Retry backend connection"
          className="ml-0.5 text-muted hover:text-foreground cursor-pointer"
        >
          <RefreshCw className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
