import { AutenticacaoErrorCode } from "@app/shared";

import { ConflictDomainError, UnauthenticatedDomainError } from "../common/errors/domain-error.js";

export class EmailJaCadastradoError extends ConflictDomainError {
  readonly code = AutenticacaoErrorCode.EMAIL_JA_CADASTRADO;

  constructor() {
    super("Este e-mail já está cadastrado", [{ path: "email", message: "Este e-mail já está cadastrado" }]);
  }
}

/** Uma só mensagem para e-mail inexistente e senha errada: não revela qual falhou. */
export class CredenciaisInvalidasError extends UnauthenticatedDomainError {
  readonly code = AutenticacaoErrorCode.CREDENCIAIS_INVALIDAS;

  constructor() {
    super("E-mail ou senha inválidos");
  }
}
