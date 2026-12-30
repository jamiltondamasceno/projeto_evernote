import {
  AnotacaoErrorCode,
  CommonErrorCode,
  MENSAGEM_IMAGEM_GRANDE,
  MENSAGEM_IMAGEM_TIPO,
  MENSAGEM_NADA_A_ALTERAR,
} from "@app/shared";

import { RequestValidationError } from "../common/errors/common-errors.js";
import { NotFoundDomainError, PayloadTooLargeDomainError } from "../common/errors/domain-error.js";

export class ImagemGrandeDemaisError extends PayloadTooLargeDomainError {
  readonly code = CommonErrorCode.PAYLOAD_TOO_LARGE;

  constructor() {
    super(MENSAGEM_IMAGEM_GRANDE, [{ path: "imagem", message: MENSAGEM_IMAGEM_GRANDE }]);
  }
}

export class TipoImagemInvalidoError extends RequestValidationError {
  constructor() {
    super([{ path: "imagem", message: MENSAGEM_IMAGEM_TIPO }]);
  }
}

export class TrocaERemocaoDeImagemError extends RequestValidationError {
  constructor() {
    super([{ path: "imagem", message: "Envie uma imagem nova ou peça para remover a atual, não as duas coisas" }]);
  }
}

export class NadaAAlterarError extends RequestValidationError {
  constructor() {
    super([{ path: "", message: MENSAGEM_NADA_A_ALTERAR }]);
  }
}

/** Inexistente, excluída ou de outra pessoa: quem chama não descobre qual dos casos é. */
export class AnotacaoNaoEncontradaError extends NotFoundDomainError {
  readonly code = AnotacaoErrorCode.ANOTACAO_NAO_ENCONTRADA;

  constructor() {
    super("Anotação não encontrada");
  }
}

export class ImagemNaoEncontradaError extends NotFoundDomainError {
  readonly code = AnotacaoErrorCode.IMAGEM_NAO_ENCONTRADA;

  constructor() {
    super("Imagem não encontrada");
  }
}
