import { SignJWT, jwtVerify } from "jose";
import { env } from "../env.js";

const secret = new TextEncoder().encode(env.JWT_SECRET);

export async function signOAuthState() {
  return new SignJWT({ purpose: "oauth_state" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(secret);
}

export async function verifyOAuthState(state: string) {
  try {
    const { payload } = await jwtVerify(state, secret);

    if (payload.purpose !== "oauth_state") {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}
