import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { type ApiError, CommonErrorCode } from "@app/shared";
import type { Response } from "express";

import { DomainError } from "../errors/domain-error.js";
import { redact } from "../logging/redact.js";

const HTTP_CODES: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: CommonErrorCode.VALIDATION_ERROR,
  [HttpStatus.UNAUTHORIZED]: CommonErrorCode.UNAUTHENTICATED,
  [HttpStatus.NOT_FOUND]: CommonErrorCode.NOT_FOUND,
  [HttpStatus.PAYLOAD_TOO_LARGE]: CommonErrorCode.PAYLOAD_TOO_LARGE,
  [HttpStatus.TOO_MANY_REQUESTS]: CommonErrorCode.TOO_MANY_REQUESTS,
};

// Erros do leitor de corpo do Express (body-parser) não são HttpException.
const BODY_ERRORS: Record<string, ApiError> = {
  "entity.too.large": { statusCode: 413, code: CommonErrorCode.PAYLOAD_TOO_LARGE, message: "Conteúdo grande demais" },
  "entity.parse.failed": { statusCode: 400, code: CommonErrorCode.VALIDATION_ERROR, message: "Corpo da requisição inválido" },
};

// Envelope único de erro. Nada de stack, SQL ou mensagem interna na resposta.
@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = this.toBody(exception);
    host.switchToHttp().getResponse<Response>().status(body.statusCode).json(body);
  }

  toBody(exception: unknown): ApiError {
    if (exception instanceof DomainError) {
      return {
        statusCode: exception.status,
        code: exception.code,
        message: exception.message,
        ...(exception.details ? { details: exception.details } : {}),
      };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const code = HTTP_CODES[statusCode];
      if (code) {
        return { statusCode, code, message: exception.message };
      }
    }

    const bodyError = BODY_ERRORS[(exception as { type?: string } | null)?.type ?? ""];
    if (bodyError) return bodyError;

    this.logger.error(redact(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception)));
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: CommonErrorCode.INTERNAL_ERROR,
      message: "Erro interno",
    };
  }
}
