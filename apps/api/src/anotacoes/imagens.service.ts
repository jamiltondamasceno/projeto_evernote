import { randomUUID } from "node:crypto";
import { mkdir, open, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";

import type { TipoImagem } from "@app/shared";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { Env } from "../config/env.js";
import { TipoImagemInvalidoError } from "./anotacoes.errors.js";
import { identificarImagem } from "./tipo-imagem.js";

export interface ArquivoImagem {
  tipo: TipoImagem;
  tamanho: number;
  conteudo: Readable;
}

const EXTENSAO: Record<TipoImagem, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const TIPO_DA_EXTENSAO = new Map(Object.entries(EXTENSAO).map(([tipo, extensao]) => [extensao, tipo as TipoImagem]));

/** Arquivos de imagem na pasta local da api. */
@Injectable()
export class ImagensService {
  private readonly logger = new Logger(ImagensService.name);
  private readonly pasta: string;

  constructor(config: ConfigService<Env, true>) {
    this.pasta = path.resolve(config.get("PASTA_IMAGENS", { infer: true }));
  }

  /** Confere o tipo pelo conteúdo, grava com nome gerado e devolve esse nome. */
  async salvar(conteudo: Buffer): Promise<string> {
    const tipo = identificarImagem(conteudo);
    if (!tipo) throw new TipoImagemInvalidoError();

    const nome = `${randomUUID()}${EXTENSAO[tipo]}`;
    await mkdir(this.pasta, { recursive: true });
    try {
      await writeFile(this.caminho(nome), conteudo, { flag: "wx", mode: 0o600 });
    } catch (error) {
      // Disco cheio, por exemplo: não deixa um arquivo pela metade.
      await this.apagar(nome);
      throw error;
    }
    return nome;
  }

  /** Quem chama precisa consumir ou destruir `conteudo`. Devolve null se o arquivo não existe. */
  async abrir(nome: string): Promise<ArquivoImagem | null> {
    const tipo = TIPO_DA_EXTENSAO.get(path.extname(nome));
    if (!tipo) return null;

    const arquivo = await open(this.caminho(nome)).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!arquivo) return null;
    try {
      const { size } = await arquivo.stat();
      return { tipo, tamanho: size, conteudo: arquivo.createReadStream() };
    } catch (error) {
      await arquivo.close();
      throw error;
    }
  }

  /** Não lança erro: um arquivo que sobra não pode esconder o motivo de ele ser apagado. */
  async apagar(nome: string): Promise<void> {
    try {
      await rm(this.caminho(nome), { force: true });
    } catch (error) {
      this.logger.error(`Falha ao apagar a imagem ${nome}: ${(error as NodeJS.ErrnoException).code}`);
    }
  }

  private caminho(nome: string): string {
    return path.join(this.pasta, nome);
  }
}
