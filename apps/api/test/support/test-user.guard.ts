import type { CanActivate, ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

import { UnauthenticatedError } from "../../src/common/errors/common-errors.js";

export const TEST_USER_HEADER = "x-test-user";

/** Só para testes: o usuário autenticado vem do cabeçalho. Sem cabeçalho, 401. */
export class TestUserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const id = request.header(TEST_USER_HEADER);
    if (!id) throw new UnauthenticatedError();
    request.user = { id };
    return true;
  }
}
