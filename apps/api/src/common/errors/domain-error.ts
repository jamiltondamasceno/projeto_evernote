// Erros de negócio lançados pelos services. O service não conhece HTTP:
// o status vem da categoria do erro e o DomainExceptionFilter monta a resposta.
//
// Exemplo em um módulo:
//   export class ProjectNotFoundError extends NotFoundDomainError {
//     readonly code = "PROJECT_NOT_FOUND";
//     constructor() { super("Projeto não encontrado"); }
//   }

export interface ErrorDetail {
  path: string;
  message: string;
}

export abstract class DomainError extends Error {
  abstract readonly code: string;
  abstract readonly status: number;
  readonly details?: ErrorDetail[];

  constructor(message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}

export abstract class BadRequestDomainError extends DomainError {
  readonly status = 400;
}

export abstract class UnauthenticatedDomainError extends DomainError {
  readonly status = 401;
}

export abstract class NotFoundDomainError extends DomainError {
  readonly status = 404;
}

export abstract class ConflictDomainError extends DomainError {
  readonly status = 409;
}

export abstract class ServiceUnavailableDomainError extends DomainError {
  readonly status = 503;
}

export abstract class PayloadTooLargeDomainError extends DomainError {
  readonly status = 413;
}

export abstract class UnprocessableDomainError extends DomainError {
  readonly status = 422;
}
