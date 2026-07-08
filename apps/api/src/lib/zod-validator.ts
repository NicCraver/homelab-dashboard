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
