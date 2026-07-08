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
