import type { Context, Next } from "hono";
import type { AppEnv } from "../app.js";
import { verifyAccessToken } from "../lib/jwt.js";

export async function authRequired(c: Context<AppEnv>, next: Next) {
  const authorization = c.req.header("Authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return c.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Missing token",
        },
      },
      401,
    );
  }

  const token = authorization.slice("Bearer ".length);
  const payload = await verifyAccessToken(token);

  if (!payload) {
    return c.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Invalid token",
        },
      },
      401,
    );
  }

  c.set("user", {
    id: payload.sub,
    role: payload.role,
  });

  await next();
}
