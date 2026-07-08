export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

export interface ApiError {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: "user" | "admin";
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
}

const STORAGE_KEY = "auth-session";

function readStorage(): AuthTokens | null {
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthTokens;
  } catch {
    return null;
  }
}

function writeStorage(tokens: AuthTokens | null) {
  if (!tokens) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
}

export const useAuthStore = defineStore("auth", () => {
  const stored = readStorage();

  const accessToken = ref<string | null>(stored?.accessToken ?? null);
  const refreshToken = ref<string | null>(stored?.refreshToken ?? null);
  const sessionId = ref<string | null>(stored?.sessionId ?? null);
  const user = ref<AuthUser | null>(null);

  const isLoggedIn = computed(() => !!accessToken.value);

  function persistTokens() {
    if (!accessToken.value || !refreshToken.value || !sessionId.value) {
      writeStorage(null);
      return;
    }

    writeStorage({
      accessToken: accessToken.value,
      refreshToken: refreshToken.value,
      sessionId: sessionId.value,
    });
  }

  function setSession(tokens: AuthTokens) {
    accessToken.value = tokens.accessToken;
    refreshToken.value = tokens.refreshToken;
    sessionId.value = tokens.sessionId;
    persistTokens();
  }

  function clearSession() {
    accessToken.value = null;
    refreshToken.value = null;
    sessionId.value = null;
    user.value = null;
    writeStorage(null);
  }

  async function exchangeGithubTicket(ticket: string) {
    const { apiRequest } = await import("@/lib/request");
    const response = await apiRequest<AuthTokens>("/auth/github/exchange", {
      method: "POST",
      body: { ticket },
      skipAuth: true,
    });

    setSession(response);
    await fetchMe();
  }

  async function fetchMe() {
    const { apiRequest } = await import("@/lib/request");
    user.value = await apiRequest<AuthUser>("/auth/me");
  }

  async function refreshTokens() {
    if (!refreshToken.value || !sessionId.value) {
      throw new Error("Missing refresh credentials");
    }

    const { apiRequest } = await import("@/lib/request");
    const response = await apiRequest<AuthTokens>("/auth/refresh", {
      method: "POST",
      body: {
        sessionId: sessionId.value,
        refreshToken: refreshToken.value,
      },
      skipAuth: true,
      skipRefresh: true,
    });

    setSession(response);
  }

  async function logout() {
    if (accessToken.value && sessionId.value) {
      try {
        const { apiRequest } = await import("@/lib/request");
        await apiRequest<null>("/auth/logout", {
          method: "POST",
          body: { sessionId: sessionId.value },
        });
      } catch {
        // ignore logout errors and clear local session anyway
      }
    }

    clearSession();
  }

  async function initialize() {
    if (!accessToken.value) {
      return;
    }

    try {
      await fetchMe();
    } catch {
      clearSession();
    }
  }

  return {
    accessToken,
    refreshToken,
    sessionId,
    user,
    isLoggedIn,
    setSession,
    clearSession,
    exchangeGithubTicket,
    fetchMe,
    refreshTokens,
    logout,
    initialize,
  };
});
