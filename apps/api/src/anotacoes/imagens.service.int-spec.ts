import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buffer } from "node:stream/consumers";

import type { ConfigService } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { JPG, PNG } from "../../test/support/imagens.js";
import type { Env } from "../config/env.js";
import { TipoImagemInvalidoError } from "./anotacoes.errors.js";
import { ImagensService } from "./imagens.service.js";

describe("ImagensService (disco)", () => {
  let raiz: string;
  let pasta: string;
  let imagens: ImagensService;

  beforeEach(async () => {
    raiz = await mkdtemp(path.join(tmpdir(), "imagens-service-"));
    pasta = path.join(raiz, "ainda", "nao-existe");
    imagens = new ImagensService({ get: () => pasta } as unknown as ConfigService<Env, true>);
  });
  afterEach(() => rm(raiz, { recursive: true, force: true }));

  it("cria a pasta, grava com nome gerado e devolve o mesmo conteúdo ao abrir", async () => {
    const nome = await imagens.salvar(JPG);

    expect(nome).toMatch(/^[0-9a-f-]{36}\.jpg$/);
    expect(await readdir(pasta)).toEqual([nome]);
    const arquivo = await imagens.abrir(nome);
    expect(arquivo).toMatchObject({ tipo: "image/jpeg", tamanho: JPG.length });
    expect(await buffer(arquivo!.conteudo)).toEqual(JPG);
  });

  it("não cria nada para um tipo não aceito", async () => {
    await expect(imagens.salvar(Buffer.from("GIF89a"))).rejects.toBeInstanceOf(TipoImagemInvalidoError);
    expect(await readdir(raiz)).toEqual([]);
  });

  it("apaga o arquivo, e apagar de novo não é erro", async () => {
    const nome = await imagens.salvar(PNG);
    await imagens.apagar(nome);
    await imagens.apagar(nome);
    expect(await readdir(pasta)).toEqual([]);
  });

  it("devolve null quando o arquivo não existe", async () => {
    await expect(imagens.abrir("00000000-0000-4000-8000-000000000000.png")).resolves.toBeNull();
  });

  it("repassa a falha quando não consegue gravar", async () => {
    await writeFile(path.join(raiz, "ainda"), "um arquivo no lugar da pasta");
    await expect(imagens.salvar(PNG)).rejects.toMatchObject({ code: "ENOTDIR" });
  });
});
