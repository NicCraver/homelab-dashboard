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

export const githubExchangeSchema = z.object({
  ticket: z.string().min(1),
});
