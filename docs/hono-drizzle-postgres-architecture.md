# Hono + Drizzle + PostgreSQL 后端架构方案

适用场景：Vue3 monorepo、小型后台、小型 SaaS、管理系统、内容系统、会员系统、表单系统、个人项目。

核心目标：

- 后端轻量，避免 NestJS / Spring Boot 这种重框架。
- 数据库直接使用 PostgreSQL，后续扩展空间更大。
- 单体服务部署，减少服务器资源占用和维护成本。
- 代码按模块拆分，后续业务扩展清晰。
- TypeScript 全栈，方便和 Vue3 前端共享类型。

---

## 0. 实施检查清单

照抄模板前，优先确认以下事项（详见各节说明）：

| 优先级 | 事项                       | 说明                                                                |
| ------ | -------------------------- | ------------------------------------------------------------------- |
| P0     | Hono RPC 链式路由          | 路由必须 `.get().post()` 链式定义，否则 `hc<AppType>` 无类型提示    |
| P0     | 补全 refresh / logout / me | access token 15 分钟过期后需 refresh 续期                           |
| P0     | email 统一 lowercase       | Zod transform + unique 约束竞态 catch `23505`                       |
| P0     | zValidator 自定义 hook     | 校验失败返回 `{ ok: false, error: {...} }` 统一格式                 |
| P1     | `/:id` UUID 校验           | 避免非法 UUID 触发 Postgres `22P02` 返回 500                        |
| P1     | Docker 方案                | monorepo 需根目录 context + `pnpm deploy`；迁移用编程式 `migrate()` |
| P1     | 优雅停机                   | SIGTERM 时 `server.close()` + `pool.end()`                          |
| P2     | 登录限流                   | auth 路由加 rate limit，防暴力破解                                  |
| P2     | refresh token 存储策略     | 明确 httpOnly cookie 或 localStorage 取舍                           |
| P2     | argon2 内存参数            | 小 VPS 调低 memoryCost，避免并发登录 OOM                            |
| P2     | 远程备份                   | pg_dump 后同步到对象存储，不只留本机                                |
| P2     | 分页参数                   | list 接口提供 limit/offset 示例                                     |

---

## 1. 技术选型

| 层级       | 技术                                   |
| ---------- | -------------------------------------- |
| HTTP 框架  | Hono                                   |
| 运行时     | Node.js                                |
| 数据库     | PostgreSQL                             |
| ORM        | Drizzle ORM                            |
| 数据库驱动 | pg / node-postgres                     |
| 参数校验   | Zod + @hono/zod-validator              |
| 鉴权       | JWT Access Token + Refresh Token       |
| 密码哈希   | argon2（可调 memoryCost）              |
| 限流       | hono-rate-limiter（auth 路由）         |
| 部署       | systemd + Caddy / Nginx（推荐）        |
| 可选部署   | Docker Compose（需注意 monorepo 打包） |
| 包管理     | pnpm                                   |

---

## 2. 总体架构

```txt
Vue3 Web
  |
  | HTTP / JSON
  v
Hono API
  |
  | service layer
  v
Repository / Drizzle ORM
  |
  v
PostgreSQL
```

后端内部采用模块化单体：

```txt
routes  ->  service  ->  repo  ->  db
```

职责划分：

| 层          | 职责                               |
| ----------- | ---------------------------------- |
| routes      | 接收 HTTP 请求、校验参数、返回响应 |
| service     | 业务逻辑，不依赖 Hono Context      |
| repo        | 数据库读写                         |
| db/schema   | 数据表结构                         |
| middlewares | 鉴权、错误处理、日志、CORS         |
| lib         | JWT、密码哈希、错误类、工具函数    |

---

## 3. 推荐 monorepo 目录结构

```txt
my-vue-monorepo/
  apps/
    web/
      src/

    api/
      src/
        app.ts
        server.ts
        env.ts

        db/
          index.ts
          schema.ts
          migrate.ts

        middlewares/
          auth.ts
          error.ts
          rate-limit.ts

        modules/
          auth/
            auth.routes.ts
            auth.service.ts
            auth.schema.ts
          users/
            users.repo.ts
          sessions/
            sessions.repo.ts
          tasks/
            tasks.routes.ts
            tasks.service.ts
            tasks.repo.ts
            tasks.schema.ts

        lib/
          crypto.ts
          jwt.ts
          http-error.ts
          pg-error.ts
          zod-validator.ts

        utils/
          date.ts

      drizzle/
      drizzle.config.ts
      package.json
      tsconfig.json

  packages/
    shared/
      src/
        types.ts

  package.json
  pnpm-workspace.yaml
```

---

## 4. API 服务依赖

在 `apps/api` 目录安装：

```bash
cd apps/api

pnpm add hono @hono/node-server
pnpm add drizzle-orm pg
pnpm add zod @hono/zod-validator
pnpm add jose argon2 dotenv
pnpm add hono-rate-limiter

pnpm add -D drizzle-kit tsx typescript @types/node @types/pg
```

---

## 5. package.json

`apps/api/package.json`

```json
{
  "name": "@my/api",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/server.js",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio"
  },
  "dependencies": {
    "@hono/node-server": "latest",
    "@hono/zod-validator": "latest",
    "argon2": "latest",
    "dotenv": "latest",
    "drizzle-orm": "latest",
    "hono": "latest",
    "hono-rate-limiter": "latest",
    "jose": "latest",
    "pg": "latest",
    "zod": "latest"
  },
  "devDependencies": {
    "@types/node": "latest",
    "@types/pg": "latest",
    "drizzle-kit": "latest",
    "tsx": "latest",
    "typescript": "latest"
  }
}
```

生产项目建议锁定具体版本，不建议长期使用 `latest`。

---

## 5.1 TypeScript 配置

代码里 import 使用 `.js` 后缀，需要 `NodeNext` 模块解析。`apps/api/tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
```

monorepo 根目录若已有 `tsconfig.base.json`，可在 `apps/api/tsconfig.json` 中 `"extends": "../../tsconfig.base.json"` 并覆盖 `outDir` / `rootDir`。

---

## 6. 环境变量

`apps/api/.env`

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=postgres://myapp:myapp_password@localhost:5432/myapp

DB_POOL_MAX=10

CORS_ORIGIN=http://localhost:5173

JWT_SECRET=replace-with-at-least-32-characters-secret
ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_DAYS=30
```

`src/env.ts`

```ts
import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),

  DATABASE_URL: z.string().min(1),
  DB_POOL_MAX: z.coerce.number().int().positive().default(10),

  CORS_ORIGIN: z.string().default("http://localhost:5173"),

  JWT_SECRET: z.string().min(32),
  ACCESS_TOKEN_EXPIRES_IN: z.string().default("15m"),
  REFRESH_TOKEN_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),
});

export const env = EnvSchema.parse(process.env);
```

---

## 7. 数据库 Schema

`src/db/schema.ts`

```ts
import { relations } from "drizzle-orm";
import { index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const taskStatusEnum = pgEnum("task_status", ["todo", "done"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),

  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),

  role: userRoleEnum("role").notNull().default("user"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    refreshTokenHash: text("refresh_token_hash").notNull(),

    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("sessions_user_id_idx").on(table.userId),
    expiresAtIdx: index("sessions_expires_at_idx").on(table.expiresAt),
  }),
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    title: text("title").notNull(),
    content: text("content"),

    status: taskStatusEnum("status").notNull().default("todo"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    userIdIdx: index("tasks_user_id_idx").on(table.userId),
    statusIdx: index("tasks_status_idx").on(table.status),
  }),
);

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  tasks: many(tasks),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  user: one(users, {
    fields: [tasks.userId],
    references: [users.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
```

---

## 8. Drizzle 数据库连接

`src/db/index.ts`

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../env.js";
import * as schema from "./schema.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export const db = drizzle(pool, { schema });
```

小项目建议：

```env
DB_POOL_MAX=5
```

如果访问量增加，再调整到：

```env
DB_POOL_MAX=10
```

单台 VPS 上不要盲目把连接池开很大，PostgreSQL 每个连接都有资源成本。

---

## 9. Drizzle 配置

`drizzle.config.ts`

```ts
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
```

生成迁移：

```bash
pnpm db:generate
```

执行迁移：

```bash
pnpm db:migrate
```

开发阶段快速同步：

```bash
pnpm db:push
```

生产环境建议使用：

```bash
pnpm db:generate
pnpm db:migrate
```

不要在生产环境随意使用 `db:push`。

---

## 10. Hono App 入口

`src/app.ts`

```ts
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
    // 若 refresh token 用 httpOnly cookie，需 credentials: true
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
```

`src/server.ts`

```ts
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
```

`src/db/migrate.ts`（生产 / Docker 启动时编程式执行迁移，不依赖 drizzle-kit CLI）：

```ts
import path from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { env } from "../env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function runMigrations() {
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  const db = drizzle(pool);

  await migrate(db, {
    migrationsFolder: path.join(__dirname, "../../drizzle"),
  });

  await pool.end();
}
```

开发环境仍用 `pnpm db:migrate`；生产 / 容器用 `runMigrations()` 在启动前执行。

---

## 11. 通用错误类

`src/lib/http-error.ts`

```ts
import type { ContentfulStatusCode } from "hono/utils/http-status";

export class HttpError extends Error {
  constructor(
    public status: ContentfulStatusCode,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}
```

`status` 使用 `ContentfulStatusCode` 而非 `number`，避免 `c.json(..., err.status)` 产生 TypeScript 类型错误。

`src/lib/pg-error.ts`

```ts
export function isPgUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: string }).code === "23505"
  );
}
```

`app.onError` 中识别 `HttpError`（已在第 10 节 `app.ts` 示例中集成）：

```ts
import { HttpError } from "./lib/http-error.js";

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
```

---

## 11.1 统一校验错误格式

`@hono/zod-validator` 默认返回自己的 400 格式，与第 17 节响应规范不一致。封装一层：

`src/lib/zod-validator.ts`

```ts
import { zValidator as baseZValidator } from "@hono/zod-validator";
import type { ValidationTargets } from "hono";
import type { ZodSchema } from "zod";

type Target = keyof ValidationTargets;

export function zValidator<T extends ZodSchema>(target: Target, schema: T) {
  return baseZValidator(target, schema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid request",
            details: result.error.flatten(),
          },
        },
        400,
      );
    }
  });
}
```

后续所有路由从 `../../lib/zod-validator.js` 引入 `zValidator`，不要直接从 `@hono/zod-validator` 引入。

---

## 12. JWT 工具

`src/lib/jwt.ts`

```ts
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
```

---

## 13. 密码与 Token 工具

`src/lib/crypto.ts`

```ts
import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";

// 小 VPS（1GB）建议降低 memoryCost，不低于 OWASP 最低建议（19MB / 2 iterations）
const ARGON2_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19_456, // 19 MB
  timeCost: 2,
  parallelism: 1,
};

export async function hashPassword(password: string) {
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(hash: string, password: string) {
  return argon2.verify(hash, password);
}

export function createRefreshToken() {
  return randomBytes(48).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
```

node-argon2 默认 memory cost 约 64MB。1GB VPS 上并发多个登录请求可能内存吃紧，上面已调低参数；若仍 OOM，可在 auth 路由加限流（见第 14.1 节）。

---

## 14. 鉴权中间件

`src/middlewares/auth.ts`

```ts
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
```

### 14.1 Auth 路由限流

`src/middlewares/rate-limit.ts`

```ts
import { rateLimiter } from "hono-rate-limiter";

export const authRateLimit = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-6",
  keyGenerator: (c) => c.req.header("x-forwarded-for") ?? c.req.header("x-real-ip") ?? "anonymous",
});
```

在 `auth.routes.ts` 最前面 `.use('*', authRateLimit)`。生产环境也可在 Caddy 层对 `/api/auth/*` 做限流，双重保险。

### 14.2 Refresh Token 存储策略

| 方案                        | 优点                                   | 缺点                                                           |
| --------------------------- | -------------------------------------- | -------------------------------------------------------------- |
| **httpOnly cookie**（推荐） | JS 无法读取，防 XSS 窃取 refresh token | 需处理 CSRF（SameSite=Lax/Strict）；`credentials: true` 有意义 |
| localStorage + Bearer       | 实现简单                               | XSS 可窃取 token；`credentials: true` 多余                     |

若用 httpOnly cookie，`/refresh` 和 `/logout` 从 cookie 读 refresh token，登录成功时 `c.header('Set-Cookie', ...)` 写入；access token 仍放内存或 sessionStorage。

下文示例采用 **JSON body 传 sessionId + refreshToken**（Bearer 模式），便于理解；生产建议改为 cookie 方案。

---

## 15. Auth 模块

### 15.1 请求校验

`src/modules/auth/auth.schema.ts`

```ts
import { z } from "zod";

const emailSchema = z
  .string()
  .email()
  .max(255)
  .transform((v) => v.toLowerCase());

export const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
});

export const refreshSchema = z.object({
  sessionId: z.string().uuid(),
  refreshToken: z.string().min(20),
});

export const logoutSchema = z.object({
  sessionId: z.string().uuid(),
});
```

email 在 Zod 层统一 `toLowerCase()`，避免 `A@x.com` 与 `a@x.com` 绕过查重。refresh 时客户端带上 `sessionId`（登录时已返回），按主键查 session 再比对 hash，避免全表扫描。

### 15.2 User Repo

`src/modules/users/users.repo.ts`

```ts
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { HttpError } from "../../lib/http-error.js";
import { isPgUniqueViolation } from "../../lib/pg-error.js";
import { users, type NewUser } from "../../db/schema.js";

export const usersRepo = {
  findByEmail(email: string) {
    return db.query.users.findFirst({
      where: eq(users.email, email),
    });
  },

  findById(id: string) {
    return db.query.users.findFirst({
      where: eq(users.id, id),
    });
  },

  async create(input: NewUser) {
    try {
      const [row] = await db.insert(users).values(input).returning();
      return row;
    } catch (err) {
      // 并发注册同一邮箱时，unique 约束抛 23505，映射为 409 而非 500
      if (isPgUniqueViolation(err)) {
        throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "Email already exists");
      }
      throw err;
    }
  },
};
```

### 15.3 Sessions Repo

`src/modules/sessions/sessions.repo.ts`

```ts
import { and, eq, lt } from "drizzle-orm";
import { db } from "../../db/index.js";
import { sessions } from "../../db/schema.js";

export const sessionsRepo = {
  findById(id: string) {
    return db.query.sessions.findFirst({
      where: eq(sessions.id, id),
      with: { user: true },
    });
  },

  async deleteById(id: string) {
    const [row] = await db.delete(sessions).where(eq(sessions.id, id)).returning();
    return row;
  },

  async deleteExpired() {
    return db.delete(sessions).where(lt(sessions.expiresAt, new Date())).returning();
  },

  async rotateSession(
    sessionId: string,
    userId: string,
    refreshTokenHash: string,
    expiresAt: Date,
  ) {
    const [row] = await db
      .update(sessions)
      .set({ refreshTokenHash, expiresAt })
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)))
      .returning();
    return row;
  },
};
```

### 15.4 Auth Service

`src/modules/auth/auth.service.ts`

```ts
import { addDays } from "../../utils/date.js";
import { db } from "../../db/index.js";
import { sessions } from "../../db/schema.js";
import { env } from "../../env.js";
import { HttpError } from "../../lib/http-error.js";
import { createRefreshToken, hashPassword, hashToken, verifyPassword } from "../../lib/crypto.js";
import { signAccessToken } from "../../lib/jwt.js";
import { sessionsRepo } from "../sessions/sessions.repo.js";
import { usersRepo } from "../users/users.repo.js";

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

    const valid = await verifyPassword(user.passwordHash, input.password);

    if (!valid) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }

    return createAuthTokens(user.id, user.role);
  },

  async refresh(input: { sessionId: string; refreshToken: string }) {
    // 顺手清理过期 session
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
      // 疑似 token 被盗用，作废该 session
      await sessionsRepo.deleteById(session.id);
      throw new HttpError(401, "INVALID_REFRESH_TOKEN", "Invalid refresh token");
    }

    // Refresh token rotation：签发新 token，旧 hash 作废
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
      role: user.role,
      createdAt: user.createdAt,
    };
  },
};

async function createAuthTokens(userId: string, role: "user" | "admin") {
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
```

`src/utils/date.ts`

```ts
export function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
```

### 15.5 Auth Routes

**必须使用链式定义**，否则 Hono RPC 类型推导失效（见第 18 节）。

`src/modules/auth/auth.routes.ts`

```ts
import { Hono } from "hono";
import type { AppEnv } from "../../app.js";
import { zValidator } from "../../lib/zod-validator.js";
import { authRequired } from "../../middlewares/auth.js";
import { authRateLimit } from "../../middlewares/rate-limit.js";
import { authService } from "./auth.service.js";
import { loginSchema, logoutSchema, refreshSchema, registerSchema } from "./auth.schema.js";

export const authRoutes = new Hono<AppEnv>()
  .use("*", authRateLimit)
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
```

---

## 16. Tasks 模块示例

### 16.1 请求校验

`src/modules/tasks/tasks.schema.ts`

```ts
import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().min(1).max(120),
  content: z.string().max(5000).optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  content: z.string().max(5000).nullable().optional(),
  status: z.enum(["todo", "done"]).optional(),
});

export const listTasksQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});
```

`idParamSchema` 防止传入非 UUID 字符串时 Postgres 抛 `22P02` 导致 500。

### 16.2 Repo

`src/modules/tasks/tasks.repo.ts`

```ts
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { tasks, type NewTask } from "../../db/schema.js";

export const tasksRepo = {
  listByUser(userId: string, options: { limit: number; offset: number }) {
    return db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, userId))
      .orderBy(desc(tasks.createdAt))
      .limit(options.limit)
      .offset(options.offset);
  },

  countByUser(userId: string) {
    return db.$count(tasks, eq(tasks.userId, userId));
  },

  findByIdForUser(id: string, userId: string) {
    return db.query.tasks.findFirst({
      where: and(eq(tasks.id, id), eq(tasks.userId, userId)),
    });
  },

  async create(input: NewTask) {
    const [row] = await db.insert(tasks).values(input).returning();
    return row;
  },

  async updateByIdForUser(
    id: string,
    userId: string,
    input: Partial<Pick<NewTask, "title" | "content" | "status">>,
  ) {
    const [row] = await db
      .update(tasks)
      .set(input)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();

    return row;
  },

  async deleteByIdForUser(id: string, userId: string) {
    const [row] = await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();

    return row;
  },
};
```

`updatedAt` 由 schema 的 `.$onUpdate(() => new Date())` 自动维护，repo 层无需手动 `set({ updatedAt })`。

### 16.3 Service

`src/modules/tasks/tasks.service.ts`

```ts
import { HttpError } from "../../lib/http-error.js";
import { tasksRepo } from "./tasks.repo.js";

export const tasksService = {
  async list(userId: string, options: { limit: number; offset: number }) {
    const [items, total] = await Promise.all([
      tasksRepo.listByUser(userId, options),
      tasksRepo.countByUser(userId),
    ]);

    return { items, total, limit: options.limit, offset: options.offset };
  },

  create(userId: string, input: { title: string; content?: string }) {
    return tasksRepo.create({
      userId,
      title: input.title,
      content: input.content ?? null,
      status: "todo",
    });
  },

  async update(
    userId: string,
    id: string,
    input: {
      title?: string;
      content?: string | null;
      status?: "todo" | "done";
    },
  ) {
    const task = await tasksRepo.updateByIdForUser(id, userId, input);

    if (!task) {
      throw new HttpError(404, "TASK_NOT_FOUND", "Task not found");
    }

    return task;
  },

  async remove(userId: string, id: string) {
    const task = await tasksRepo.deleteByIdForUser(id, userId);

    if (!task) {
      throw new HttpError(404, "TASK_NOT_FOUND", "Task not found");
    }

    return task;
  },
};
```

### 16.4 Routes

**链式定义**（RPC 类型推导要求，同 auth 模块）。

`src/modules/tasks/tasks.routes.ts`

```ts
import { Hono } from "hono";
import type { AppEnv } from "../../app.js";
import { zValidator } from "../../lib/zod-validator.js";
import { authRequired } from "../../middlewares/auth.js";
import {
  createTaskSchema,
  idParamSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from "./tasks.schema.js";
import { tasksService } from "./tasks.service.js";

export const taskRoutes = new Hono<AppEnv>()
  .use("*", authRequired)
  .get("/", zValidator("query", listTasksQuerySchema), async (c) => {
    const user = c.get("user");
    const query = c.req.valid("query");
    const data = await tasksService.list(user.id, query);

    return c.json({ ok: true, data });
  })
  .post("/", zValidator("json", createTaskSchema), async (c) => {
    const user = c.get("user");
    const input = c.req.valid("json");
    const data = await tasksService.create(user.id, input);

    return c.json({ ok: true, data }, 201);
  })
  .patch(
    "/:id",
    zValidator("param", idParamSchema),
    zValidator("json", updateTaskSchema),
    async (c) => {
      const user = c.get("user");
      const { id } = c.req.valid("param");
      const input = c.req.valid("json");
      const data = await tasksService.update(user.id, id, input);

      return c.json({ ok: true, data });
    },
  )
  .delete("/:id", zValidator("param", idParamSchema), async (c) => {
    const user = c.get("user");
    const { id } = c.req.valid("param");

    await tasksService.remove(user.id, id);

    return c.json({ ok: true, data: null });
  });
```

---

## 17. API 响应规范

成功：

```json
{
  "ok": true,
  "data": {}
}
```

失败：

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request"
  }
}
```

推荐错误码：

```txt
UNAUTHORIZED
FORBIDDEN
NOT_FOUND
VALIDATION_ERROR
CONFLICT
INTERNAL_SERVER_ERROR
EMAIL_ALREADY_EXISTS
INVALID_CREDENTIALS
INVALID_REFRESH_TOKEN
REFRESH_TOKEN_EXPIRED
SESSION_NOT_FOUND
TASK_NOT_FOUND
```

校验失败时 `error.details` 携带 Zod `flatten()` 结果（见第 11.1 节），便于前端展示字段级错误。

---

## 18. 前端类型共享（Hono RPC）

### 18.1 关键要求：链式路由

Hono RPC 的类型推导依赖**链式调用**累积路由类型。以下写法 **无效**：

```ts
// ❌ 类型不会累积到 authRoutes 上
export const authRoutes = new Hono<AppEnv>()
authRoutes.post('/register', ...)
authRoutes.post('/login', ...)
```

必须改成：

```ts
// ✅ 链式定义，typeof authRoutes 包含完整端点类型
export const authRoutes = new Hono<AppEnv>()
  .post('/register', ...)
  .post('/login', ...)
```

`app.ts` 中 `export type AppType = typeof routes` 同理，`routes` 必须是 `.basePath().route().route()` 链式结果。本文档第 15、16 节已按此写法提供。

### 18.2 前端使用

在后端 `package.json` 中导出类型入口：

```json
{
  "exports": {
    ".": "./dist/server.js",
    "./types": {
      "types": "./dist/app.d.ts"
    }
  }
}
```

前端使用：

```ts
import { hc } from "hono/client";
import type { AppType } from "@my/api/types";

export const api = hc<AppType>(import.meta.env.VITE_API_URL);

// 类型安全的调用示例
const res = await api.api.tasks.$get({ query: { limit: "20", offset: "0" } });
```

前端环境变量：

```env
VITE_API_URL=http://localhost:3000
```

开发时若不想等 build，可在 `apps/api/package.json` 加 `"types": "./src/app.ts"` 临时指向源码（仅开发）。

---

## 19. 本地开发数据库

### 19.1 Docker Compose

`docker-compose.yml`

```yaml
services:
  postgres:
    image: postgres:18-alpine
    container_name: myapp-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: myapp
      POSTGRES_USER: myapp
      POSTGRES_PASSWORD: myapp_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

启动：

```bash
docker compose up -d
```

停止：

```bash
docker compose down
```

查看日志：

```bash
docker compose logs -f postgres
```

执行迁移：

```bash
cd apps/api
pnpm db:migrate
```

启动 API：

```bash
pnpm dev
```

---

## 20. 生产部署方案 A：单 VPS + systemd + Caddy

推荐给小项目。

### 20.1 服务器目录

```txt
/opt/myapp/
  api/
    dist/
    package.json
    node_modules/
  backups/
```

### 20.2 PostgreSQL 安装

Debian / Ubuntu：

```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib
```

创建数据库和用户：

```bash
sudo -u postgres psql
```

```sql
CREATE USER myapp WITH ENCRYPTED PASSWORD 'replace-with-strong-password';
CREATE DATABASE myapp OWNER myapp;
\q
```

用 `OWNER` 直接赋予库级权限，比 `GRANT ALL ON SCHEMA public` 更干净，避免 PostgreSQL 15+ 默认 public schema 权限变更带来的坑。

生产环境 `DATABASE_URL`：

```env
DATABASE_URL=postgres://myapp:replace-with-strong-password@127.0.0.1:5432/myapp
```

### 20.3 systemd

`/etc/myapp/api.env`

```env
NODE_ENV=production
PORT=3000
DATABASE_URL=postgres://myapp:replace-with-strong-password@127.0.0.1:5432/myapp
DB_POOL_MAX=5
CORS_ORIGIN=https://example.com
JWT_SECRET=replace-with-at-least-32-characters-secret
ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_DAYS=30
```

`/etc/systemd/system/myapp-api.service`

```ini
[Unit]
Description=MyApp Hono API
After=network.target postgresql.service

[Service]
Type=simple
User=myapp
WorkingDirectory=/opt/myapp/api
EnvironmentFile=/etc/myapp/api.env
ExecStart=/usr/bin/node /opt/myapp/api/dist/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

启动：

```bash
sudo systemctl daemon-reload
sudo systemctl enable myapp-api
sudo systemctl start myapp-api
```

查看日志：

```bash
journalctl -u myapp-api -f
```

### 20.4 Caddy 反向代理

`/etc/caddy/Caddyfile`

```txt
api.example.com {
  reverse_proxy 127.0.0.1:3000
}
```

重载：

```bash
sudo systemctl reload caddy
```

---

## 21. 生产部署方案 B：Docker Compose

适合想把 API 和 PostgreSQL 都容器化的小项目。

**注意**：pnpm monorepo 的 `pnpm-lock.yaml` 在根目录，Docker build context 必须是 **monorepo 根目录**，不能只用 `./apps/api`。迁移在 API 启动时通过 `runMigrations()` 编程式执行（见第 10 节），runner 镜像不依赖 drizzle-kit。

`docker-compose.yml`（放在 monorepo 根目录）：

```yaml
services:
  postgres:
    image: postgres:18-alpine
    container_name: myapp-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: myapp
      POSTGRES_USER: myapp
      POSTGRES_PASSWORD: myapp_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U myapp -d myapp"]
      interval: 5s
      timeout: 5s
      retries: 5

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    container_name: myapp-api
    restart: unless-stopped
    environment:
      NODE_ENV: production
      PORT: 3000
      DATABASE_URL: postgres://myapp:myapp_password@postgres:5432/myapp
      DB_POOL_MAX: 5
      CORS_ORIGIN: https://example.com
      JWT_SECRET: replace-with-at-least-32-characters-secret
      ACCESS_TOKEN_EXPIRES_IN: 15m
      REFRESH_TOKEN_EXPIRES_DAYS: 30
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      # 前面有 Caddy 反代时，只绑定本机，避免 API 直接暴露公网
      - "127.0.0.1:3000:3000"

volumes:
  postgres_data:
```

`apps/api/Dockerfile`

```dockerfile
FROM node:24-alpine AS build
WORKDIR /app

RUN corepack enable

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json ./apps/api/

RUN pnpm fetch --filter @my/api

COPY . .

RUN pnpm install --frozen-lockfile --filter @my/api
RUN pnpm --filter @my/api build
RUN pnpm deploy --filter @my/api --prod /prod/api

FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /prod/api ./
# 迁移 SQL 文件需打进镜像，供 runMigrations() 使用
COPY --from=build /app/apps/api/drizzle ./drizzle

EXPOSE 3000

CMD ["node", "dist/server.js"]
```

部署：

```bash
docker compose up -d --build
```

迁移在 `server.ts` 启动时自动执行（`NODE_ENV=production` 时调用 `runMigrations()`），无需 `docker compose exec api pnpm db:migrate`。

若坚持手动迁移，在 build 阶段保留 drizzle-kit 或单独跑一次性迁移 job，**不要**在只有 `dist/` 的 runner 镜像里执行 `pnpm db:migrate`。

---

## 22. 数据库备份

### 22.1 手动备份

```bash
pg_dump \
  --dbname="postgres://myapp:replace-with-strong-password@127.0.0.1:5432/myapp" \
  --format=custom \
  --file="/opt/myapp/backups/myapp-$(date +%F-%H%M).dump"
```

### 22.2 恢复备份

```bash
pg_restore \
  --dbname="postgres://myapp:replace-with-strong-password@127.0.0.1:5432/myapp" \
  --clean \
  --if-exists \
  "/opt/myapp/backups/myapp-2026-01-01-1200.dump"
```

### 22.3 定时备份

`/opt/myapp/scripts/backup-db.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/opt/myapp/backups"
TIMESTAMP="$(date +%F-%H%M)"
DUMP_FILE="$BACKUP_DIR/myapp-$TIMESTAMP.dump"

mkdir -p "$BACKUP_DIR"

# 从环境文件读取 DATABASE_URL，避免脚本里明文密码
set -a
source /etc/myapp/api.env
set +a

pg_dump \
  --dbname="$DATABASE_URL" \
  --format=custom \
  --file="$DUMP_FILE"

# 删除 14 天前的本地备份
find "$BACKUP_DIR" -type f -name "*.dump" -mtime +14 -delete

# 同步到对象存储（示例：rclone，需提前配置 remote）
# rclone copy "$DUMP_FILE" remote:myapp-backups/
```

也可用 `~/.pgpass` 代替环境文件：

```txt
# ~/.pgpass  权限 600
127.0.0.1:5432:myapp:myapp:replace-with-strong-password
```

**不要只备份到本机 VPS**。机器故障时本地备份一起丢失，至少用 rclone / rsync 同步一份到 S3、R2、B2 等对象存储。

赋权：

```bash
chmod +x /opt/myapp/scripts/backup-db.sh
```

Cron：

```bash
crontab -e
```

```cron
0 3 * * * /opt/myapp/scripts/backup-db.sh
```

---

## 23. PostgreSQL 资源建议

小 VPS，例如 1 核 1GB / 2GB 内存，可以先这样：

API：

```env
DB_POOL_MAX=5
```

PostgreSQL 不要一开始开很多连接。小项目更应该控制 API 连接池，而不是靠堆连接数。

后续访问量增加后再考虑：

```txt
Nginx / Caddy
  -> API 多实例
  -> PgBouncer
  -> PostgreSQL
```

初期不建议直接上 PgBouncer，除非连接数已经成为问题。

---

## 24. 安全建议

生产环境必须做到：

- `JWT_SECRET` 使用强随机字符串，不要提交到 Git。
- `DATABASE_URL` 不要暴露给前端。
- PostgreSQL 不要直接暴露公网端口。
- API 只监听 `127.0.0.1` 或只通过反向代理暴露。
- CORS 只允许正式前端域名。
- 用户密码只存 argon2 哈希。
- Refresh token 只存 hash，不存明文；启用 refresh token rotation。
- 定期备份数据库，并同步到异地对象存储。
- 后台接口加角色权限判断。
- 所有写接口都做 Zod 校验，统一错误格式。
- auth 路由加限流，防暴力破解。
- 明确 refresh token 存储策略（推荐 httpOnly cookie）。

---

## 25. 推荐开发流程

```bash
# 1. 启动数据库
docker compose up -d postgres

# 2. 生成迁移
cd apps/api
pnpm db:generate

# 3. 执行迁移
pnpm db:migrate

# 4. 启动 API
pnpm dev

# 5. 启动前端
cd ../web
pnpm dev
```

---

## 26. 后续可扩展模块

建议按业务模块继续扩展：

```txt
modules/
  auth/
  users/
  tasks/
  files/
  settings/
  admin/
  billing/
```

每个模块保持：

```txt
xxx.routes.ts
xxx.service.ts
xxx.repo.ts
xxx.schema.ts
```

---

## 27. 最终推荐部署形态

小项目最推荐：

```txt
一台 VPS
  - Caddy
  - Hono API
  - PostgreSQL
  - systemd
  - pg_dump 定时备份
```

不推荐一开始使用：

```txt
Kubernetes
微服务
Redis
复杂消息队列
过度 Docker 编排
多数据库
```

当前最合适的基础后端模板：

```txt
Hono + Drizzle + PostgreSQL + Zod + JWT + systemd + Caddy
```

小项目优先用 **方案 A（systemd + Caddy）**；Docker 方案需按第 21 节 monorepo 打包方式配置，不要直接照抄单包 Dockerfile。
