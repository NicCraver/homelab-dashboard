import { SignJWT, jwtVerify } from "jose";
import { env } from "../env.js";

const secret = new TextEncoder().encode(env.JWT_SECRET);

export async function signAccessToken(input: { userId: string; role: "user" | "admin" }) {
  return new SignJWT({
    role: input.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(input.userId)
    .setIssuedAt()
    .setExpirationTime(env.ACCESS_TOKEN_EXPIRES_IN)
    .sign(secret);
}

export async function verifyAccessToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret);

    if (!payload.sub) return null;

    return {
      sub: payload.sub,
      role: payload.role === "admin" ? "admin" : "user",
    } as const;
  } catch {
    return null;
  }
}
