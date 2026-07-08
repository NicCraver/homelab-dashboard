import { addDays } from "../../utils/date.js";
import { env } from "../../env.js";
import { HttpError } from "../../lib/http-error.js";
import { createRefreshToken, hashPassword, hashToken, verifyPassword } from "../../lib/crypto.js";
import { signAccessToken } from "../../lib/jwt.js";
import { sessionsRepo } from "../sessions/sessions.repo.js";
import { usersRepo } from "../users/users.repo.js";
import { createAuthTokens } from "./auth.tokens.js";

export const authService = {
  async register(input: { email: string; password: string }) {
    const existing = await usersRepo.findByEmail(input.email);

    if (existing) {
      throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "Email already exists");
    }

    const user = await usersRepo.create({
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: "user",
    });

    return createAuthTokens(user.id, user.role);
  },

  async login(input: { email: string; password: string }) {
    const user = await usersRepo.findByEmail(input.email);

    if (!user) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }

    if (!user.passwordHash) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Please sign in with GitHub");
    }

    const valid = await verifyPassword(user.passwordHash, input.password);

    if (!valid) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }

    return createAuthTokens(user.id, user.role);
  },

  async refresh(input: { sessionId: string; refreshToken: string }) {
    await sessionsRepo.deleteExpired();

    const session = await sessionsRepo.findById(input.sessionId);

    if (!session || !session.user) {
      throw new HttpError(401, "INVALID_REFRESH_TOKEN", "Invalid refresh token");
    }

    if (session.expiresAt < new Date()) {
      await sessionsRepo.deleteById(session.id);
      throw new HttpError(401, "REFRESH_TOKEN_EXPIRED", "Refresh token expired");
    }

    const tokenHash = hashToken(input.refreshToken);

    if (tokenHash !== session.refreshTokenHash) {
      await sessionsRepo.deleteById(session.id);
      throw new HttpError(401, "INVALID_REFRESH_TOKEN", "Invalid refresh token");
    }

    const newRefreshToken = createRefreshToken();
    const newExpiresAt = addDays(new Date(), env.REFRESH_TOKEN_EXPIRES_DAYS);

    await sessionsRepo.rotateSession(
      session.id,
      session.userId,
      hashToken(newRefreshToken),
      newExpiresAt,
    );

    const accessToken = await signAccessToken({
      userId: session.user.id,
      role: session.user.role,
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
      sessionId: session.id,
    };
  },

  async logout(input: { sessionId: string; userId: string }) {
    const session = await sessionsRepo.findById(input.sessionId);

    if (!session || session.userId !== input.userId) {
      throw new HttpError(404, "SESSION_NOT_FOUND", "Session not found");
    }

    await sessionsRepo.deleteById(session.id);
  },

  async me(userId: string) {
    const user = await usersRepo.findById(userId);

    if (!user) {
      throw new HttpError(404, "USER_NOT_FOUND", "User not found");
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      createdAt: user.createdAt,
    };
  },
};
