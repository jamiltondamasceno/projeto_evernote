import { TAMANHO_MAXIMO_IMAGEM } from "@app/shared";
import {
  type CallHandler,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Observable } from "rxjs";

import { RequestValidationError } from "../common/errors/common-errors.js";
import { ImagemGrandeDemaisError } from "./anotacoes.errors.js";

/** O que o multer entrega. O nome e o tipo informados no envio são ignorados de propósito. */
export interface ArquivoEnviado {
  buffer: Buffer;
}

/**
 * Lê o formulário da anotação. A imagem fica só na memória, com o limite aplicado durante o
 * recebimento: nada vai para o disco antes de todos os campos serem validados.
 */
@Injectable()
export class EnvioImagemInterceptor extends FileInterceptor("imagem", {
  limits: {
    fileSize: TAMANHO_MAXIMO_IMAGEM,
    files: 1,
    // titulo, descricao, concluida e, na edição, removerImagem.
    fields: 4,
    parts: 5,
    fieldNameSize: 20,
    // Folga sobre os 10.000 caracteres da descrição, que em UTF-8 ocupam até 3 bytes cada.
    fieldSize: 64 * 1024,
    headerPairs: 10,
  },
}) {
  override async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    try {
      return await super.intercept(context, next);
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      if (error.getStatus() === Number(HttpStatus.PAYLOAD_TOO_LARGE)) throw new ImagemGrandeDemaisError();
      throw new RequestValidationError([{ path: "", message: "Formulário inválido: envie até uma imagem" }]);
    }
  }
}
