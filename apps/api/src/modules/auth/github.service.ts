import { env } from "../../env.js";
import { HttpError } from "../../lib/http-error.js";
import {
  buildAuthorizeUrl,
  exchangeCodeForToken,
  fetchGitHubUser,
  fetchPrimaryEmail,
} from "../../lib/github.js";
import { signOAuthState, verifyOAuthState } from "../../lib/oauth-state.js";
import { signOAuthTicket, verifyOAuthTicket } from "../../lib/oauth-ticket.js";
import { usersRepo } from "../users/users.repo.js";
import { createAuthTokens } from "./auth.tokens.js";

export const githubService = {
  async startOAuth() {
    const state = await signOAuthState();
    return buildAuthorizeUrl(state);
  },

  async handleCallback(input: { code: string | undefined; state: string | undefined }) {
    if (!input.code || !input.state) {
      throw new HttpError(400, "INVALID_OAUTH_CALLBACK", "Missing OAuth callback parameters");
    }

    const validState = await verifyOAuthState(input.state);

    if (!validState) {
      throw new HttpError(400, "INVALID_OAUTH_STATE", "Invalid OAuth state");
    }

    const accessToken = await exchangeCodeForToken(input.code);
    const githubUser = await fetchGitHubUser(accessToken);
    const email = (await fetchPrimaryEmail(accessToken)) ?? githubUser.email?.toLowerCase() ?? null;

    if (!email) {
      throw new HttpError(
        400,
        "GITHUB_EMAIL_REQUIRED",
        "GitHub account must have a verified primary email",
      );
    }

    const user = await usersRepo.findOrCreateFromGitHub({
      githubId: String(githubUser.id),
      email,
      name: githubUser.name,
      avatarUrl: githubUser.avatar_url,
    });

    const tokens = await createAuthTokens(user.id, user.role);
    const ticket = await signOAuthTicket(tokens);

    return `${env.FRONTEND_URL}/auth/callback?ticket=${encodeURIComponent(ticket)}`;
  },

  buildErrorRedirect(errorCode: string) {
    return `${env.FRONTEND_URL}/auth/callback?error=${encodeURIComponent(errorCode)}`;
  },

  async exchangeTicket(ticket: string) {
    const payload = await verifyOAuthTicket(ticket);

    if (!payload) {
      throw new HttpError(401, "INVALID_OAUTH_TICKET", "Invalid or expired OAuth ticket");
    }

    return payload;
  },
};
