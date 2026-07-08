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
