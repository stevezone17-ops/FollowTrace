import { apiRequest, ApiRequestError, type ApiFetchOptions } from "@/lib/api-client";
import { env } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export interface AuthenticatedUserApiResponse {
  id: string;
  email: string | null;
  role: string;
  aal: string | null;
}

export class SessionExpiredError extends Error {
  constructor(message = "Your session has expired. Please sign in again.") {
    super(message);
    this.name = "SessionExpiredError";
  }
}

/**
 * Executes an authenticated FastAPI request using the in-memory Supabase
 * session access token (never persisted to localStorage). Automatically
 * attempts a single session refresh on 401 before raising SessionExpiredError.
 */
export async function authenticatedApiRequest<T>(
  path: string,
  options: ApiFetchOptions = {},
  request = apiRequest
): Promise<T> {
  if (!env.isSupabaseConfigured) {
    throw new ApiRequestError("Supabase is not configured.", {
      isNetworkError: true,
    });
  }

  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  let accessToken = session?.access_token;
  if (!accessToken) {
    const { data: refreshed, error: refreshError } =
      await supabase.auth.refreshSession();
    if (refreshError || !refreshed.session?.access_token) {
      throw new SessionExpiredError();
    }
    accessToken = refreshed.session.access_token;
  }

  try {
    return await request<T>(path, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch (error) {
    if (error instanceof ApiRequestError && error.statusCode === 401) {
      const { data: refreshed, error: refreshError } =
        await supabase.auth.refreshSession();

      if (refreshError || !refreshed.session?.access_token) {
        throw new SessionExpiredError();
      }

      return await request<T>(path, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${refreshed.session.access_token}`,
        },
      });
    }
    throw error;
  }
}
