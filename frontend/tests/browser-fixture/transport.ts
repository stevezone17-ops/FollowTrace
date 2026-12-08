import type { ApiFetchOptions } from "@/lib/api-client";

// Only the isolated component-test bundle resolves the auth module to this adapter.
export function authenticatedApiRequest<T>(
  path: string,
  options: ApiFetchOptions,
  transport: (path: string, options: ApiFetchOptions) => Promise<T>
) {
  return transport(path, options);
}
