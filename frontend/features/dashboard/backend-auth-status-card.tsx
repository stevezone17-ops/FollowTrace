"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RefreshCw, ServerOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiRequestError } from "@/lib/api-client";
import {
  authenticatedApiRequest,
  SessionExpiredError,
  type AuthenticatedUserApiResponse,
} from "@/lib/authenticated-api";

type SyncState = "loading" | "verified" | "offline" | "error";

export function BackendAuthStatusCard() {
  const router = useRouter();
  const [state, setState] = React.useState<SyncState>("loading");
  const [apiUser, setApiUser] =
    React.useState<AuthenticatedUserApiResponse | null>(null);
  const [errorText, setErrorText] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let active = true;

    async function runVerification() {
      try {
        const data = await authenticatedApiRequest<AuthenticatedUserApiResponse>(
          "/api/v1/users/me"
        );
        if (!active) return;
        setApiUser(data);
        setErrorText(null);
        setState("verified");
      } catch (error) {
        if (!active) return;
        if (error instanceof SessionExpiredError) {
          router.push(
            `/sign-in?message=${encodeURIComponent(
              "Your session expired. Please sign in again."
            )}`
          );
          return;
        }
        if (
          error instanceof ApiRequestError &&
          (error.isNetworkError || error.isTimeout)
        ) {
          setState("offline");
          setErrorText(
            "FastAPI backend is currently unreachable. Your SSR session remains active, and demo analytics continue to work."
          );
          return;
        }
        setState("error");
        setErrorText(
          error instanceof Error
            ? error.message
            : "Unable to verify session with backend API."
        );
      }
    }

    void runVerification();
    return () => {
      active = false;
    };
  }, [attempt, router]);

  function handleRetry() {
    setState("loading");
    setErrorText(null);
    setAttempt((prev) => prev + 1);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold">
            Backend JWT Verification
          </CardTitle>
          {state === "loading" && <Badge variant="muted">Verifying...</Badge>}
          {state === "verified" && (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" />
              API Verified
            </Badge>
          )}
          {state === "offline" && (
            <Badge variant="warning">
              <ServerOff className="h-3 w-3" />
              Backend Offline
            </Badge>
          )}
          {state === "error" && <Badge variant="danger">Verification Error</Badge>}
        </div>
        <CardDescription>
          Live verification of your Supabase JWT against FastAPI{" "}
          <code className="font-mono text-xs">/api/v1/users/me</code>.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {state === "verified" && apiUser ? (
          <p className="text-xs font-mono text-muted">
            Verified user: {apiUser.id} · role={apiUser.role}
          </p>
        ) : (
          <p className="text-xs text-muted">
            {errorText ?? "Checking backend API connection..."}
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleRetry}
          disabled={state === "loading"}
          className="w-fit shrink-0"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${state === "loading" ? "animate-spin" : ""}`}
          />
          <span>Re-verify</span>
        </Button>
      </CardContent>
    </Card>
  );
}
