import { finished } from "node:stream";

import {
  type ConsultaAnotacoes,
  consultaAnotacoesSchema,
  type DadosAnotacao,
  dadosAnotacaoSchema,
  type IdAnotacao,
  idAnotacaoSchema,
  type ListaAnotacoes,
} from "@app/shared";
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";

import type { AuthUser } from "../common/auth/auth-user.js";
import { CurrentUser } from "../common/auth/current-user.decorator.js";
import { AnotacoesService } from "./anotacoes.service.js";
import { type ArquivoEnviado, EnvioImagemInterceptor } from "./envio-imagem.interceptor.js";

@Controller("anotacoes")
export class AnotacoesController {
  constructor(private readonly anotacoes: AnotacoesService) {}

  @Get()
  listar(
    @CurrentUser() usuario: AuthUser,
    @Query({ schema: consultaAnotacoesSchema }) consulta: ConsultaAnotacoes,
  ): Promise<ListaAnotacoes> {
    return this.anotacoes.listar(usuario.id, consulta);
  }

  @Post()
  @UseInterceptors(EnvioImagemInterceptor)
  criar(
    @CurrentUser() usuario: AuthUser,
    @Body({ schema: dadosAnotacaoSchema }) dados: DadosAnotacao,
    @UploadedFile() imagem?: ArquivoEnviado,
  ): Promise<IdAnotacao> {
    return this.anotacoes.criar(usuario.id, dados, imagem?.buffer);
  }

  // Cada card do painel pede a sua imagem: o limite geral acabaria em poucas visitas.
  @Get(":id/imagem")
  @Throttle({ default: { ttl: 60_000, limit: 1_000 } })
  async abrirImagem(
    @CurrentUser() usuario: AuthUser,
    @Param({ schema: idAnotacaoSchema }) { id }: IdAnotacao,
    @Res({ passthrough: true }) resposta: Response,
  ): Promise<StreamableFile> {
    const { tipo, tamanho, conteudo } = await this.anotacoes.abrirImagem(usuario.id, id);
    // Fecha o arquivo também quando quem pediu desiste no meio.
    finished(resposta, () => conteudo.destroy());
    resposta.setHeader("Cache-Control", "private, no-store");
    // Falha de leitura no meio do envio: corta a conexão, sem expor a mensagem do sistema.
    return new StreamableFile(conteudo, { type: tipo, length: tamanho }).setErrorHandler(() => resposta.destroy());
  }
}
