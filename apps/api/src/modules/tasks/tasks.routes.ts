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
