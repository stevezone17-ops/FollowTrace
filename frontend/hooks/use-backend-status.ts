"use client";

import * as React from "react";
import { apiClient, ApiRequestError } from "@/lib/api-client";
import type { ApiStatusResponse } from "@/types";

export type BackendConnectionState = "checking" | "online" | "offline";

export interface UseBackendStatusResult {
  state: BackendConnectionState;
  statusData: ApiStatusResponse | null;
  errorMessage: string | null;
  retry: () => void;
}

export function useBackendStatus(): UseBackendStatusResult {
  const [state, setState] = React.useState<BackendConnectionState>("checking");
  const [statusData, setStatusData] = React.useState<ApiStatusResponse | null>(
    null
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  const retry = React.useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  React.useEffect(() => {
    let active = true;

    async function checkBackend() {
      setState("checking");
      setErrorMessage(null);

      try {
        await apiClient.getHealth({ timeoutMs: 3500 });
        const status = await apiClient.getV1Status({ timeoutMs: 3500 });
        if (!active) return;
        setStatusData(status);
        setState("online");
      } catch (error) {
        if (!active) return;
        setStatusData(null);
        setState("offline");
        if (error instanceof ApiRequestError) {
          setErrorMessage(
            error.isTimeout
              ? "Backend health check timed out"
              : "Backend API unavailable (demo mode active)"
          );
        } else {
          setErrorMessage("Backend API unavailable (demo mode active)");
        }
      }
    }

    void checkBackend();

    return () => {
      active = false;
    };
  }, [attempt]);

  return { state, statusData, errorMessage, retry };
}
