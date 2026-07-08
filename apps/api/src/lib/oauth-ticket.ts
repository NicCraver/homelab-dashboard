import { SignJWT, jwtVerify } from "jose";
import { env } from "../env.js";

const secret = new TextEncoder().encode(env.JWT_SECRET);

export type OAuthTicketPayload = {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
};

export async function signOAuthTicket(payload: OAuthTicketPayload) {
  return new SignJWT({ ...payload, purpose: "oauth_ticket" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("60s")
    .sign(secret);
}

export async function verifyOAuthTicket(ticket: string): Promise<OAuthTicketPayload | null> {
  try {
    const { payload } = await jwtVerify(ticket, secret);

    if (payload.purpose !== "oauth_ticket") {
      return null;
    }

    if (
      typeof payload.accessToken !== "string" ||
      typeof payload.refreshToken !== "string" ||
      typeof payload.sessionId !== "string"
    ) {
      return null;
    }

    return {
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      sessionId: payload.sessionId,
    };
  } catch {
    return null;
  }
}
