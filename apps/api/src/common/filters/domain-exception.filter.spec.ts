import { HttpStatus, Logger, NotFoundException } from "@nestjs/common";
import { ThrottlerException } from "@nestjs/throttler";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RequestValidationError } from "../errors/common-errors.js";
import { ConflictDomainError } from "../errors/domain-error.js";
import { DomainExceptionFilter } from "./domain-exception.filter.js";

class ExampleConflictError extends ConflictDomainError {
  readonly code = "EXAMPLE_CONFLICT";
}

describe("DomainExceptionFilter", () => {
  const filter = new DomainExceptionFilter();

  beforeEach(() => {
    vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
  });

  it("usa status e code do erro de domínio", () => {
    expect(filter.toBody(new ExampleConflictError("Já existe"))).toEqual({
      statusCode: 409,
      code: "EXAMPLE_CONFLICT",
      message: "Já existe",
    });
  });

  it("inclui details em erro de validação", () => {
    const body = filter.toBody(new RequestValidationError([{ path: "quantity", message: "Obrigatório" }]));
    expect(body).toMatchObject({ statusCode: 400, code: "VALIDATION_ERROR", details: [{ path: "quantity" }] });
  });

  it("mapeia rota inexistente para NOT_FOUND", () => {
    expect(filter.toBody(new NotFoundException())).toMatchObject({ statusCode: 404, code: "NOT_FOUND" });
  });

  it("mapeia limite de requisições para TOO_MANY_REQUESTS", () => {
    expect(filter.toBody(new ThrottlerException())).toMatchObject({ statusCode: 429, code: "TOO_MANY_REQUESTS" });
  });

  it("esconde detalhes de erro desconhecido", () => {
    const body = filter.toBody(new Error("SELECT * FROM users falhou"));
    expect(body).toEqual({ statusCode: HttpStatus.INTERNAL_SERVER_ERROR, code: "INTERNAL_ERROR", message: "Erro interno" });
  });
});
