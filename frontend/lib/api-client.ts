import { env } from "@/lib/env";
import type { ApiHealthResponse, ApiStatusResponse } from "@/types";

export class ApiRequestError extends Error {
  readonly statusCode: number | null;
  readonly isTimeout: boolean;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    options: {
      statusCode?: number | null;
      isTimeout?: boolean;
      isNetworkError?: boolean;
    } = {}
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.statusCode = options.statusCode ?? null;
    this.isTimeout = Boolean(options.isTimeout);
    this.isNetworkError = Boolean(options.isNetworkError);
  }
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  responseType?: "json" | "blob" | "download";
}

export type ApiDownload = { blob: Blob; filename: string | null };

const DEFAULT_TIMEOUT_MS = 4500;

/**
 * Reusable HTTP client with timeout, abort handling, and normalized errors.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, headers, signal, responseType = "json", ...rest } = options;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", cancel, { once: true });
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${env.apiBaseUrl}${normalizedPath}`;

  try {
    const response = await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });

    if (!response.ok) {
      const failure = await response.json().catch(() => null);
      throw new ApiRequestError(
        typeof failure?.error?.message === "string"
          ? failure.error.message
          : `API request failed with status ${response.status}`,
        { statusCode: response.status }
      );
    }

    if (responseType === "download") {
      const candidate = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1];
      const filename = candidate && /^followtrace_[a-z0-9_.-]+\.(csv|json)$/.test(candidate) ? candidate : null;
      return { blob: await response.blob(), filename } as T;
    }
    return (responseType === "blob" ? await response.blob() : await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiRequestError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      if (signal?.aborted) throw error;
      throw new ApiRequestError("API request timed out", { isTimeout: true });
    }
    throw new ApiRequestError("Unable to reach FollowTrace API", {
      isNetworkError: true,
    });
  } finally {
    signal?.removeEventListener("abort", cancel);
    globalThis.clearTimeout(timeoutId);
  }
}

export const apiClient = {
  getHealth: (options?: ApiFetchOptions) =>
    apiRequest<ApiHealthResponse>("/health", options),
  getV1Status: (options?: ApiFetchOptions) =>
    apiRequest<ApiStatusResponse>("/api/v1/status", options),
};
