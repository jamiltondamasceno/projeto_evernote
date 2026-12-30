import { CommonErrorCode } from "@app/shared";

import {
  BadRequestDomainError,
  type ErrorDetail,
  ServiceUnavailableDomainError,
  UnauthenticatedDomainError,
} from "./domain-error.js";

export class RequestValidationError extends BadRequestDomainError {
  readonly code = CommonErrorCode.VALIDATION_ERROR;

  constructor(details: ErrorDetail[]) {
    super("Dados inválidos", details);
  }
}

export class UnauthenticatedError extends UnauthenticatedDomainError {
  readonly code = CommonErrorCode.UNAUTHENTICATED;

  constructor() {
    super("Autenticação necessária");
  }
}

export class DatabaseUnavailableError extends ServiceUnavailableDomainError {
  readonly code = CommonErrorCode.SERVICE_UNAVAILABLE;

  constructor() {
    super("Serviço indisponível");
  }
}
