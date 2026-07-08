import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { env } from "./env.js";
import { HttpError } from "./lib/http-error.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { taskRoutes } from "./modules/tasks/tasks.routes.js";

export type AppEnv = {
  Variables: {
    user: {
      id: string;
      role: "user" | "admin";
    };
  };
};

const app = new Hono<AppEnv>();

app.use("*", logger());

app.use(
  "/api/*",
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
);

app.get("/health", (c) => {
  return c.json({
    ok: true,
    service: "api",
  });
});

const routes = app.basePath("/api").route("/auth", authRoutes).route("/tasks", taskRoutes);

app.notFound((c) => {
  return c.json(
    {
      ok: false,
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
      },
    },
    404,
  );
});

app.onError((err, c) => {
  if (err instanceof HttpError) {
    return c.json(
      {
        ok: false,
        error: {
          code: err.code,
          message: err.message,
        },
      },
      err.status,
    );
  }

  console.error(err);

  return c.json(
    {
      ok: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
      },
    },
    500,
  );
});

export type AppType = typeof routes;

export default app;
