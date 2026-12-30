import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { describe, expect, it } from "vitest";

import type { AutenticacaoService } from "../../autenticacao/autenticacao.service.js";
import { UnauthenticatedError } from "../errors/common-errors.js";
import { AccessGuard } from "./access.guard.js";
import { Public } from "./public.decorator.js";

class Example {
  @Public()
  open(): void {}

  closed(): void {}
}

function contextFor(handler: () => void, request: Partial<Request> = { headers: {} }): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => Example,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe("AccessGuard", () => {
  const autenticacao = {
    validarToken: async (token: string) => {
      if (token !== "token-valido") throw new UnauthenticatedError();
      return { id: "pessoa-a" };
    },
  } as AutenticacaoService;
  const guard = new AccessGuard(new Reflector(), autenticacao);

  it("libera rota @Public() sem token", async () => {
    await expect(guard.canActivate(contextFor(Example.prototype.open))).resolves.toBe(true);
  });

  it.each([undefined, "", "Bearer", "Bearer ", "Basic token-valido", "token-valido", "Bearer outro-token"])(
    "nega rota sem @Public() quando o cabeçalho é %j (fail-closed)",
    async (authorization) => {
      const request: Partial<Request> = { headers: { authorization } };
      await expect(guard.canActivate(contextFor(Example.prototype.closed, request))).rejects.toThrow(
        UnauthenticatedError,
      );
      expect(request.user).toBeUndefined();
    },
  );

  it("com token válido libera e anexa o usuário à requisição", async () => {
    const request: Partial<Request> = { headers: { authorization: "Bearer token-valido" } };
    await expect(guard.canActivate(contextFor(Example.prototype.closed, request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: "pessoa-a" });
  });
});
