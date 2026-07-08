import { ofetch, type FetchOptions } from "ofetch";
import type { ApiResponse } from "@/stores/auth";

type RequestOptions = FetchOptions<"json"> & {
  skipAuth?: boolean;
  skipRefresh?: boolean;
  _retry?: boolean;
};

const baseURL = import.meta.env.VITE_API_BASE_URL ?? "/api";

const rawRequest = ofetch.create({
  baseURL,
});

async function getAuthStore() {
  const { useAuthStore } = await import("@/stores/auth");
  return useAuthStore();
}

export async function apiRequest<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const auth = await getAuthStore();
  const headers = new Headers(options.headers);

  if (!options.skipAuth && auth.accessToken) {
    headers.set("Authorization", `Bearer ${auth.accessToken}`);
  }

  try {
    const response = await rawRequest<ApiResponse<T>>(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(response.error.message);
    }

    return response.data;
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status;

    if (
      status === 401 &&
      !options.skipAuth &&
      !options.skipRefresh &&
      !options._retry &&
      auth.refreshToken &&
      auth.sessionId
    ) {
      try {
        await auth.refreshTokens();
        return apiRequest<T>(url, { ...options, _retry: true });
      } catch {
        auth.clearSession();
      }
    }

    throw error;
  }
}

export function getGithubLoginUrl() {
  const apiOrigin = import.meta.env.VITE_API_ORIGIN ?? "http://localhost:3000";
  return `${apiOrigin}/api/auth/github`;
}
