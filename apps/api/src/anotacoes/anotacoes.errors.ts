import { AnotacaoErrorCode, CommonErrorCode, MENSAGEM_IMAGEM_GRANDE, MENSAGEM_IMAGEM_TIPO } from "@app/shared";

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

export class ImagemNaoEncontradaError extends NotFoundDomainError {
  readonly code = AnotacaoErrorCode.IMAGEM_NAO_ENCONTRADA;

  constructor() {
    super("Imagem não encontrada");
  }
}
