import { env } from "../env.js";
import { HttpError } from "./http-error.js";

const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const GITHUB_API_URL = "https://api.github.com";

const GITHUB_SCOPES = "read:user user:email";

export function buildAuthorizeUrl(state: string) {
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: env.GITHUB_CALLBACK_URL,
    scope: GITHUB_SCOPES,
    state,
  });

  return `${GITHUB_AUTHORIZE_URL}?${params.toString()}`;
}

export async function exchangeCodeForToken(code: string) {
  const response = await fetch(GITHUB_TOKEN_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: env.GITHUB_CALLBACK_URL,
    }),
  });

  if (!response.ok) {
    throw new HttpError(502, "GITHUB_TOKEN_EXCHANGE_FAILED", "Failed to exchange GitHub code");
  }

  const data = (await response.json()) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };

  if (!data.access_token) {
    throw new HttpError(
      502,
      "GITHUB_TOKEN_EXCHANGE_FAILED",
      data.error_description ?? data.error ?? "Failed to exchange GitHub code",
    );
  }

  return data.access_token;
}

export type GitHubUser = {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  email: string | null;
};

export async function fetchGitHubUser(accessToken: string) {
  const response = await fetch(`${GITHUB_API_URL}/user`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (!response.ok) {
    throw new HttpError(502, "GITHUB_USER_FETCH_FAILED", "Failed to fetch GitHub user");
  }

  return (await response.json()) as GitHubUser;
}

type GitHubEmail = {
  email: string;
  primary: boolean;
  verified: boolean;
};

export async function fetchPrimaryEmail(accessToken: string) {
  const response = await fetch(`${GITHUB_API_URL}/user/emails`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (!response.ok) {
    throw new HttpError(502, "GITHUB_EMAIL_FETCH_FAILED", "Failed to fetch GitHub emails");
  }

  const emails = (await response.json()) as GitHubEmail[];
  const primary = emails.find((item) => item.primary && item.verified);

  return primary?.email.toLowerCase() ?? null;
}
