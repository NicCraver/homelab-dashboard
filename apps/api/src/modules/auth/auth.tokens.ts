import { addDays } from "../../utils/date.js";
import { db } from "../../db/index.js";
import { sessions } from "../../db/schema.js";
import { env } from "../../env.js";
import { createRefreshToken, hashToken } from "../../lib/crypto.js";
import { signAccessToken } from "../../lib/jwt.js";

export async function createAuthTokens(userId: string, role: "user" | "admin") {
  const accessToken = await signAccessToken({ userId, role });
  const refreshToken = createRefreshToken();

  const [session] = await db
    .insert(sessions)
    .values({
      userId,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: addDays(new Date(), env.REFRESH_TOKEN_EXPIRES_DAYS),
    })
    .returning();

  return {
    accessToken,
    refreshToken,
    sessionId: session.id,
  };
}
