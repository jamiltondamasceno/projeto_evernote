import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import path from "node:path";

import { TAMANHO_MAXIMO_IMAGEM } from "@app/shared";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { createTestApp } from "./support/app.js";
import { criarAnotacao } from "./support/factories/index.js";
import { arquivosSalvos, JPG, PNG, WEBP } from "./support/imagens.js";
import { criarSessao } from "./support/sessao.js";
import { TEST_USER_HEADER } from "./support/test-user.guard.js";

const pasta = () => process.env.PASTA_IMAGENS as string;

describe("criar anotação e abrir a imagem (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ultimoIp = 0;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  afterAll(() => app.close());
  // A pasta é recriada pela api no próximo envio.
  beforeEach(async () => {
    for (const arquivo of await arquivosSalvos()) await rm(path.join(pasta(), arquivo));
  });

  // Um IP por pedido, para o limite geral de requisições não interferir.
  const postar = (token: string) =>
    request(app.getHttpServer())
      .post("/anotacoes")
      .set("x-forwarded-for", `198.51.100.${++ultimoIp}`)
      .auth(token, { type: "bearer" });
  const abrir = (token: string, id: string) =>
    request(app.getHttpServer()).get(`/anotacoes/${id}/imagem`).auth(token, { type: "bearer" });
  const listar = (token: string) => request(app.getHttpServer()).get("/anotacoes").auth(token, { type: "bearer" });
  const total = (usuarioId: string) => prisma.anotacao.count({ where: { usuarioId } });

  describe("POST /anotacoes", () => {
    it("sem token responde 401 e não guarda nada", async () => {
      await request(app.getHttpServer()).post("/anotacoes").field("titulo", "x").attach("imagem", PNG, "a.png").expect(401);
      expect(await arquivosSalvos()).toEqual([]);
    });

    it("cria sem imagem, com a data do banco, e devolve só o id", async () => {
      const { usuario, token } = await criarSessao(app);
      const antes = Date.now();

      const criada = await postar(token)
        .field({ titulo: " Compras ", descricao: "Leite\r\nPão", concluida: "true" })
        .expect(201);

      const anotacao = await prisma.anotacao.findFirstOrThrow({ where: { usuarioId: usuario.id } });
      expect(criada.body).toEqual({ id: anotacao.id });
      expect(anotacao).toMatchObject({ titulo: "Compras", descricao: "Leite\nPão", concluida: true, imagem: null });
      expect(Math.abs(anotacao.criadoEm.getTime() - antes)).toBeLessThan(60_000);
      expect(await arquivosSalvos()).toEqual([]);
    });

    it("a anotação é sempre de quem está logado, mesmo enviando o id de outra pessoa", async () => {
      const ana = await criarSessao(app);
      const bia = await criarSessao(app);
      await postar(bia.token).field({ titulo: "Da Bia", usuarioId: ana.usuario.id }).expect(201);
      expect(await total(ana.usuario.id)).toBe(0);
      expect(await total(bia.usuario.id)).toBe(1);
    });

    it.each([
      ["image/png", ".png", PNG],
      ["image/jpeg", ".jpg", JPG],
      ["image/webp", ".webp", WEBP],
    ])("guarda %s pelo conteúdo, ignorando o nome e o tipo enviados", async (tipo, extensao, conteudo) => {
      const { usuario, token } = await criarSessao(app);

      const { body } = await postar(token)
        .field("titulo", "Com imagem")
        .attach("imagem", conteudo, { filename: "../../fuga.html", contentType: "text/html" })
        .expect(201);

      const { imagem } = await prisma.anotacao.findFirstOrThrow({ where: { usuarioId: usuario.id } });
      expect(imagem).toMatch(new RegExp(`^[0-9a-f-]{36}\\${extensao}$`));
      expect(await arquivosSalvos()).toEqual([imagem]);
      const res = await abrir(token, body.id).expect(200);
      expect(res.headers["content-type"]).toBe(tipo);
      expect(res.headers["content-length"]).toBe(String(conteudo.length));
      expect(res.headers["cache-control"]).toBe("private, no-store");
      expect(res.headers["x-content-type-options"]).toBe("nosniff");
      expect(res.body).toEqual(conteudo);
      expect((await listar(token).expect(200)).body.anotacoes).toMatchObject([{ id: body.id, versaoImagem: imagem?.slice(0, 8) }]);
    });

    it("aceita imagem com exatamente 5 MB e recusa com um byte a mais", async () => {
      const { usuario, token } = await criarSessao(app);
      const imagem = Buffer.alloc(TAMANHO_MAXIMO_IMAGEM);
      PNG.copy(imagem);

      await postar(token).field("titulo", "No limite").attach("imagem", imagem, "a.png").expect(201);
      const res = await postar(token)
        .field("titulo", "Acima")
        .attach("imagem", Buffer.concat([imagem, Buffer.alloc(1)]), "a.png")
        .expect(413);

      expect(res.body).toEqual({
        statusCode: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: "A imagem pode ter no máximo 5 MB",
        details: [{ path: "imagem", message: "A imagem pode ter no máximo 5 MB" }],
      });
      expect(await total(usuario.id)).toBe(1);
      expect(await arquivosSalvos()).toHaveLength(1);
    });

    it.each([
      ["texto com nome e tipo de imagem", Buffer.from("<script>alert(1)</script>")],
      ["GIF", Buffer.from("GIF89a......")],
      ["arquivo vazio", Buffer.alloc(0)],
    ])("recusa %s, sem guardar nada", async (_caso, conteudo) => {
      const { usuario, token } = await criarSessao(app);
      const res = await postar(token)
        .field("titulo", "x")
        .attach("imagem", conteudo, { filename: "foto.png", contentType: "image/png" })
        .expect(400);
      expect(res.body).toMatchObject({
        code: "VALIDATION_ERROR",
        details: [{ path: "imagem", message: "Envie uma imagem JPG, PNG ou WebP" }],
      });
      expect(await total(usuario.id)).toBe(0);
      expect(await arquivosSalvos()).toEqual([]);
    });

    it.each([
      [{ titulo: " " }, "titulo"],
      [{ titulo: "a".repeat(121) }, "titulo"],
      [{ titulo: "a\0b" }, "titulo"],
      [{ titulo: "x", descricao: "a".repeat(10_001) }, "descricao"],
      [{ titulo: "x", descricao: "a\0b" }, "descricao"],
      [{ titulo: "x", concluida: "sim" }, "concluida"],
    ])("campo inválido responde 400 e a imagem enviada junto não fica guardada (caso %#)", async (campos, campo) => {
      const { usuario, token } = await criarSessao(app);
      // A imagem chega antes dos campos: ela não pode ser gravada até tudo ser validado.
      const res = await postar(token).attach("imagem", PNG, "a.png").field(campos).expect(400);
      expect(res.body).toMatchObject({ code: "VALIDATION_ERROR", details: [{ path: campo }] });
      expect(await total(usuario.id)).toBe(0);
      expect(await arquivosSalvos()).toEqual([]);
    });

    it.each([
      ["duas imagens", (r: request.Test) => r.attach("imagem", PNG, "a.png").attach("imagem", PNG, "b.png")],
      ["arquivo em outro campo", (r: request.Test) => r.attach("titulo", PNG, "a.png")],
      ["campos demais", (r: request.Test) => r.field({ a: "1", b: "2", c: "3", d: "4" })],
      ["campo de texto enorme", (r: request.Test) => r.field("descricao", "a".repeat(70_000))],
    ])("recusa %s com o envelope padrão, sem guardar nada", async (_caso, montar) => {
      const { usuario, token } = await criarSessao(app);
      const res = await montar(postar(token).field("titulo", "x")).expect(400);
      expect(res.body).toEqual({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "Dados inválidos",
        details: [{ path: "", message: "Formulário inválido: envie até uma imagem" }],
      });
      expect(await total(usuario.id)).toBe(0);
      expect(await arquivosSalvos()).toEqual([]);
    });
  });

  describe("GET /anotacoes/:id/imagem", () => {
    const criarComImagem = async (token: string): Promise<string> =>
      (await postar(token).field("titulo", "x").attach("imagem", PNG, "a.png").expect(201)).body.id;

    it("outra pessoa não abre a imagem, nem quem está sem sessão", async () => {
      const ana = await criarSessao(app);
      const bia = await criarSessao(app);
      const id = await criarComImagem(ana.token);

      const daBia = await abrir(bia.token, id).expect(404);
      expect(daBia.body).toEqual({ statusCode: 404, code: "IMAGEM_NAO_ENCONTRADA", message: "Imagem não encontrada" });
      await request(app.getHttpServer()).get(`/anotacoes/${id}/imagem`).expect(401);
      await abrir(ana.token, id).expect(200);
    });

    it("responde o mesmo 404 para inexistente, sem imagem, excluída e arquivo ausente do disco", async () => {
      const { usuario, token } = await criarSessao(app);
      const semImagem = await criarAnotacao(prisma, usuario.id);
      const excluida = await criarComImagem(token);
      await prisma.anotacao.update({ where: { id: excluida }, data: { deletadoEm: new Date() } });
      const semArquivo = await criarAnotacao(prisma, usuario.id, { imagem: `${randomUUID()}.png` });

      for (const id of [randomUUID(), semImagem.id, excluida, semArquivo.id]) {
        const res = await abrir(token, id).expect(404);
        expect(res.body).toEqual({ statusCode: 404, code: "IMAGEM_NAO_ENCONTRADA", message: "Imagem não encontrada" });
      }
    });

    it("id inválido responde 400", async () => {
      const { token } = await criarSessao(app);
      const res = await abrir(token, "abc").expect(400);
      expect(res.body).toMatchObject({ code: "VALIDATION_ERROR", details: [{ path: "id" }] });
    });
  });
});

describe("falha do banco ao criar anotação (e2e)", () => {
  it("responde 500 genérico e apaga o arquivo já gravado", async () => {
    // Usuário que não existe no banco: a chave estrangeira recusa a gravação.
    const app = await createTestApp({ asUser: true });
    try {
      const res = await request(app.getHttpServer())
        .post("/anotacoes")
        .set(TEST_USER_HEADER, randomUUID())
        .field("titulo", "x")
        .attach("imagem", PNG, "a.png")
        .expect(500);
      expect(res.body).toEqual({ statusCode: 500, code: "INTERNAL_ERROR", message: "Erro interno" });
      expect(await arquivosSalvos()).toEqual([]);
    } finally {
      await app.close();
    }
  });
});
