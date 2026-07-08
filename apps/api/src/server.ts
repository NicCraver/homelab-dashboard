import { serve } from "@hono/node-server";
import type { ServerType } from "@hono/node-server";
import app from "./app.js";
import { pool } from "./db/index.js";
import { runMigrations } from "./db/migrate.js";
import { env } from "./env.js";

async function main() {
  if (env.NODE_ENV === "production") {
    await runMigrations();
  }

  const server: ServerType = serve(
    {
      fetch: app.fetch,
      port: env.PORT,
    },
    (info) => {
      console.log(`API running on http://localhost:${info.port}`);
    },
  );

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);

    server.close(() => {
      pool
        .end()
        .then(() => process.exit(0))
        .catch((err) => {
          console.error("Error closing pool:", err);
          process.exit(1);
        });
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
