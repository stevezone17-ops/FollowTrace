import type { ApiFetchOptions } from "@/lib/api-client";
import { env } from "@/lib/env";

// Only the isolated component-test bundle resolves the auth module to this adapter.
export function authenticatedApiRequest<T>(
  path: string,
  options: ApiFetchOptions = {},
  transport: (path: string, options: ApiFetchOptions) => Promise<T> = async (path, options) => {
    const { responseType, timeoutMs: _timeout, ...requestOptions } = options;
    void _timeout;
    const response = await fetch(env.apiBaseUrl + path, requestOptions);
    if (!response.ok) throw new Error("History request failed.");
    if (responseType === "download") {
      const candidate = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1];
      return { blob: await response.blob(), filename: candidate && /^followtrace_[a-z0-9_.-]+\.(csv|json)$/.test(candidate) ? candidate : null };
    }
    return responseType === "blob" ? response.blob() : response.json();
  }
) {
  const token = process.env.FOLLOWTRACE_TEST_TOKEN;
  return transport(path, { ...options, headers: {
    ...options.headers, ...(token ? { Authorization: "Bearer " + token } : {}),
  }});
}
