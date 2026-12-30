import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

import { UnauthenticatedError } from "../errors/common-errors.js";
import type { AuthUser } from "./auth-user.js";

/** Usuário autenticado. Nunca leia userId de body, query ou params. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const user = ctx.switchToHttp().getRequest<Request>().user;
  if (!user) throw new UnauthenticatedError();
  return user;
});
