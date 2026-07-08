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
