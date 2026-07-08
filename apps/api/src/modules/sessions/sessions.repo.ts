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
