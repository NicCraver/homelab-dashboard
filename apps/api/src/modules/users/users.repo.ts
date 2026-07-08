import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { users } from "../../db/schema.js";
import { HttpError } from "../../lib/http-error.js";
import { isPgUniqueViolation } from "../../lib/pg-error.js";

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

  findByGithubId(githubId: string) {
    return db.query.users.findFirst({
      where: eq(users.githubId, githubId),
    });
  },

  async create(input: {
    email: string;
    passwordHash?: string | null;
    githubId?: string | null;
    name?: string | null;
    avatarUrl?: string | null;
    role?: "user" | "admin";
  }) {
    try {
      const [row] = await db
        .insert(users)
        .values({
          email: input.email,
          passwordHash: input.passwordHash ?? null,
          githubId: input.githubId ?? null,
          name: input.name ?? null,
          avatarUrl: input.avatarUrl ?? null,
          role: input.role ?? "user",
        })
        .returning();
      return row;
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "Email already exists");
      }
      throw err;
    }
  },

  async linkGithubAccount(
    userId: string,
    input: { githubId: string; name: string | null; avatarUrl: string | null },
  ) {
    try {
      const [row] = await db
        .update(users)
        .set({
          githubId: input.githubId,
          name: input.name,
          avatarUrl: input.avatarUrl,
        })
        .where(eq(users.id, userId))
        .returning();
      return row;
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        throw new HttpError(409, "GITHUB_ALREADY_LINKED", "GitHub account already linked");
      }
      throw err;
    }
  },

  async createFromGithub(input: {
    githubId: string;
    email: string;
    name: string | null;
    avatarUrl: string | null;
  }) {
    return this.create({
      email: input.email,
      githubId: input.githubId,
      name: input.name,
      avatarUrl: input.avatarUrl,
      passwordHash: null,
    });
  },

  async findOrCreateFromGitHub(input: {
    githubId: string;
    email: string;
    name: string | null;
    avatarUrl: string | null;
  }) {
    const existingByGithub = await this.findByGithubId(input.githubId);

    if (existingByGithub) {
      return existingByGithub;
    }

    const existingByEmail = await this.findByEmail(input.email);

    if (existingByEmail) {
      const linked = await this.linkGithubAccount(existingByEmail.id, {
        githubId: input.githubId,
        name: input.name,
        avatarUrl: input.avatarUrl,
      });

      if (!linked) {
        throw new HttpError(404, "USER_NOT_FOUND", "User not found");
      }

      return linked;
    }

    return this.createFromGithub(input);
  },
};
