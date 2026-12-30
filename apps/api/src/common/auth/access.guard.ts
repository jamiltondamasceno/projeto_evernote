import { type CanActivate, type ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";

import { AutenticacaoService } from "../../autenticacao/autenticacao.service.js";
import { UnauthenticatedError } from "../errors/common-errors.js";
import { IS_PUBLIC_KEY } from "./public.decorator.js";

// Guard global (APP_GUARD). FAIL-CLOSED: rota sem @Public() exige um token
// válido em "Authorization: Bearer <token>"; o dono do token vai em request.user.
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly autenticacao: AutenticacaoService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = /^Bearer (\S+)$/i.exec(request.headers.authorization ?? "")?.[1];
    if (!token) throw new UnauthenticatedError();

    request.user = await this.autenticacao.validarToken(token);
    return true;
  }
}
