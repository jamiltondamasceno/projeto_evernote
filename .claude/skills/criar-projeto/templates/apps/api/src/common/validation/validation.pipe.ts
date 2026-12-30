import { StandardSchemaValidationPipe } from "@nestjs/common";

import type { ErrorDetail } from "../errors/domain-error.js";
import { RequestValidationError } from "../errors/common-errors.js";

type Issue = { message: string; path?: ReadonlyArray<PropertyKey | { key: PropertyKey }> };

export function issuesToDetails(issues: readonly Issue[]): ErrorDetail[] {
  return issues.map((issue) => ({
    path: (issue.path ?? [])
      .map((segment) => String(typeof segment === "object" ? segment.key : segment))
      .join("."),
    message: issue.message,
  }));
}

// Pipe global: valida @Body({ schema }), @Query({ schema }) e @Param(..., { schema })
// com os schemas Zod de @app/shared e devolve 400 VALIDATION_ERROR.
export function createValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    transform: true,
    exceptionFactory: (issues) => new RequestValidationError(issuesToDetails(issues)),
  });
}
