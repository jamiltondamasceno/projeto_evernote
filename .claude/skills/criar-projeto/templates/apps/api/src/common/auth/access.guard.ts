import { type CanActivate, type ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import { UnauthenticatedError } from "../errors/common-errors.js";
import { IS_PUBLIC_KEY } from "./public.decorator.js";

// Guard global (APP_GUARD). FAIL-CLOSED: toda rota sem @Public() é negada.
// O recurso de conta e acesso substitui o bloqueio abaixo pela validação do
// token de acesso e anexa request.user. Nunca troque por "return true".
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    throw new UnauthenticatedError();
  }
}
