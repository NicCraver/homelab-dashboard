import { Hono } from "hono";
import type { AppEnv } from "../../app.js";
import { HttpError } from "../../lib/http-error.js";
import { zValidator } from "../../lib/zod-validator.js";
import { authRequired } from "../../middlewares/auth.js";
import { authRateLimit } from "../../middlewares/rate-limit.js";
import { authService } from "./auth.service.js";
import { githubService } from "./github.service.js";
import {
  githubExchangeSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
} from "./auth.schema.js";

export const authRoutes = new Hono<AppEnv>()
  .use("*", authRateLimit)
  .get("/github", async (c) => {
    const url = await githubService.startOAuth();
    return c.redirect(url);
  })
  .get("/github/callback", async (c) => {
    try {
      const redirectUrl = await githubService.handleCallback({
        code: c.req.query("code"),
        state: c.req.query("state"),
      });

      return c.redirect(redirectUrl);
    } catch (err) {
      const errorCode = err instanceof HttpError ? err.code : "OAUTH_FAILED";
      return c.redirect(githubService.buildErrorRedirect(errorCode));
    }
  })
  .post("/github/exchange", zValidator("json", githubExchangeSchema), async (c) => {
    const input = c.req.valid("json");
    const data = await githubService.exchangeTicket(input.ticket);

    return c.json({ ok: true, data });
  })
  .post("/register", zValidator("json", registerSchema), async (c) => {
    const input = c.req.valid("json");
    const data = await authService.register(input);

    return c.json({ ok: true, data }, 201);
  })
  .post("/login", zValidator("json", loginSchema), async (c) => {
    const input = c.req.valid("json");
    const data = await authService.login(input);

    return c.json({ ok: true, data });
  })
  .post("/refresh", zValidator("json", refreshSchema), async (c) => {
    const input = c.req.valid("json");
    const data = await authService.refresh(input);

    return c.json({ ok: true, data });
  })
  .post("/logout", authRequired, zValidator("json", logoutSchema), async (c) => {
    const user = c.get("user");
    const input = c.req.valid("json");

    await authService.logout({ sessionId: input.sessionId, userId: user.id });

    return c.json({ ok: true, data: null });
  })
  .get("/me", authRequired, async (c) => {
    const user = c.get("user");
    const data = await authService.me(user.id);

    return c.json({ ok: true, data });
  });
