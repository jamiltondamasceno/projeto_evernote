import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import path from "node:path";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { createTestApp } from "./support/app.js";
import { criarAnotacao } from "./support/factories/index.js";
import { arquivosSalvos, JPG, PNG, WEBP } from "./support/imagens.js";
import { criarSessao } from "./support/sessao.js";

const NAO_ENCONTRADA = { statusCode: 404, code: "ANOTACAO_NAO_ENCONTRADA", message: "Anotação não encontrada" };
const ANTES = new Date("2026-01-01T12:00:00Z");

describe("ver, alterar e excluir anotação (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ultimoIp = 0;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  afterAll(() => app.close());
  beforeEach(async () => {
    for (const arquivo of await arquivosSalvos()) await rm(path.join(process.env.PASTA_IMAGENS as string, arquivo));
  });

  // Um IP por pedido, para o limite geral de requisições não interferir.
  const pedir = (metodo: "get" | "patch" | "delete" | "post", rota: string, token: string) =>
    request(app.getHttpServer())[metodo](rota)
      .set("x-forwarded-for", `198.51.100.${++ultimoIp}`)
      .auth(token, { type: "bearer" });
  const ver = (token: string, id: string) => pedir("get", `/anotacoes/${id}`, token);
  const alterar = (token: string, id: string) => pedir("patch", `/anotacoes/${id}`, token);
  const excluir = (token: string, id: string) => pedir("delete", `/anotacoes/${id}`, token);
  const noBanco = (id: string) => prisma.anotacao.findUniqueOrThrow({ where: { id } });

  /** Pessoa com uma anotação antiga, para dar para ver a data de alteração mudar. */
  async function criarCenario(dados: Parameters<typeof criarAnotacao>[2] = {}) {
    const { usuario, token } = await criarSessao(app);
    const anotacao = await criarAnotacao(prisma, usuario.id, {
      titulo: "Compras",
      descricao: "Leite\nPão",
      criadoEm: ANTES,
      atualizadoEm: ANTES,
      ...dados,
    });
    return { usuario, token, id: anotacao.id };
  }
  async function criarComImagem(conteudo = PNG) {
    const { usuario, token } = await criarSessao(app);
    const { body } = await pedir("post", "/anotacoes", token)
      .field("titulo", "Férias")
      .attach("imagem", conteudo, "a.png")
      .expect(201);
    const id = body.id as string;
    return { usuario, token, id, arquivo: (await noBanco(id)).imagem as string };
  }

  it("ver devolve a anotação inteira, sem dono nem nome de arquivo", async () => {
    const { token, id } = await criarCenario({ imagem: "abcdefgh-interno.png" });
    await ver(token, id).expect(200, {
      id,
      titulo: "Compras",
      descricao: "Leite\nPão",
      concluida: false,
      versaoImagem: "abcdefgh",
      criadoEm: ANTES.toISOString(),
      atualizadoEm: ANTES.toISOString(),
    });
  });

  describe("anotação que a pessoa não pode acessar", () => {
    const acoes = {
      ver,
      "alterar os dados": (token: string, id: string) => alterar(token, id).send({ titulo: "Invadida" }),
      concluir: (token: string, id: string) => alterar(token, id).send({ concluida: true }),
      "trocar a imagem": (token: string, id: string) => alterar(token, id).attach("imagem", JPG, "b.jpg"),
      "remover a imagem": (token: string, id: string) => alterar(token, id).send({ removerImagem: true }),
      excluir,
    };

    it.each(Object.entries(acoes))("%s responde o mesmo 404 e não muda nada", async (_acao, executar) => {
      const daAna = await criarComImagem();
      const excluida = await criarCenario({ deletadoEm: ANTES });
      const { token: tokenDaBia } = await criarSessao(app);
      const antes = [await noBanco(daAna.id), await noBanco(excluida.id)];

      await executar(tokenDaBia, daAna.id).expect(404, NAO_ENCONTRADA);
      await executar(excluida.token, excluida.id).expect(404, NAO_ENCONTRADA);
      await executar(tokenDaBia, randomUUID()).expect(404, NAO_ENCONTRADA);

      expect([await noBanco(daAna.id), await noBanco(excluida.id)]).toEqual(antes);
      expect(await arquivosSalvos()).toEqual([daAna.arquivo]);
    });

    it.each(Object.entries(acoes))("%s com id que não é UUID responde 400", async (_acao, executar) => {
      const { token } = await criarSessao(app);
      const res = await executar(token, "abc").expect(400);
      expect(res.body).toMatchObject({ code: "VALIDATION_ERROR", details: [{ path: "id" }] });
    });

    it.each(["get", "patch", "delete"] as const)("%s sem token responde 401", async (metodo) => {
      const { id } = await criarCenario();
      await request(app.getHttpServer())[metodo](`/anotacoes/${id}`).expect(401);
    });
  });

  describe("PATCH /anotacoes/:id", () => {
    it.each([
      [{ titulo: " Feira " }, { titulo: "Feira" }],
      [{ descricao: "" }, { descricao: "" }],
      [{ concluida: true }, { concluida: true }],
    ])("altera só o que veio: %j", async (corpo, esperado) => {
      const { token, id } = await criarCenario();
      const antes = await noBanco(id);

      const res = await alterar(token, id).send(corpo).expect(200);

      const depois = await noBanco(id);
      expect(depois).toEqual({ ...antes, ...esperado, atualizadoEm: depois.atualizadoEm });
      expect(depois.atualizadoEm.getTime()).toBeGreaterThan(ANTES.getTime());
      expect((await ver(token, id)).body).toEqual(res.body);
      expect(res.body).toMatchObject({ ...esperado, atualizadoEm: depois.atualizadoEm.toISOString() });
    });

    it("concluir e reabrir gravam o estado pedido, mesmo repetido", async () => {
      const { token, id } = await criarCenario();
      for (const concluida of [true, true, false, false]) {
        expect((await alterar(token, id).send({ concluida }).expect(200)).body.concluida).toBe(concluida);
      }
    });

    it("não deixa mudar o dono: campo desconhecido responde 400", async () => {
      const { token, id } = await criarCenario();
      const outra = await criarSessao(app);
      const res = await alterar(token, id).send({ titulo: "x", usuarioId: outra.usuario.id }).expect(400);
      expect(res.body.details).toEqual([{ path: "", message: "Campo desconhecido: usuarioId" }]);
      expect((await noBanco(id)).titulo).toBe("Compras");
    });

    it.each([
      ["sem corpo", (r: request.Test) => r],
      ["objeto vazio", (r: request.Test) => r.send({})],
      ["só um pedido de não remover a imagem", (r: request.Test) => r.send({ removerImagem: false })],
    ])("%s responde 400 explicando", async (_caso, montar) => {
      const { token, id } = await criarCenario();
      const res = await montar(alterar(token, id)).expect(400);
      expect(res.body).toMatchObject({ code: "VALIDATION_ERROR", details: [{ message: "Informe ao menos um campo para alterar" }] });
      expect((await noBanco(id)).atualizadoEm).toEqual(ANTES);
    });

    it.each([
      [{ titulo: " " }, "titulo"],
      [{ titulo: null }, "titulo"],
      [{ descricao: "a".repeat(10_001) }, "descricao"],
      [{ concluida: "sim" }, "concluida"],
    ])("campo inválido responde 400 apontando o campo (caso %#)", async (corpo, campo) => {
      const { token, id } = await criarCenario();
      const res = await alterar(token, id).send(corpo).expect(400);
      expect(res.body).toMatchObject({ code: "VALIDATION_ERROR", details: [{ path: campo }] });
    });
  });

  describe("imagem", () => {
    it("trocar grava a nova, apaga o arquivo antigo e mantém os outros campos", async () => {
      const { token, id, arquivo } = await criarComImagem(PNG);

      const { body } = await alterar(token, id).attach("imagem", WEBP, "nova.webp").expect(200);

      const { imagem, titulo } = await noBanco(id);
      expect(imagem).toMatch(/\.webp$/);
      expect(titulo).toBe("Férias");
      expect(await arquivosSalvos()).toEqual([imagem]);
      expect(body.versaoImagem).not.toBe(arquivo.slice(0, 8));
      expect((await pedir("get", `/anotacoes/${id}/imagem`, token).expect(200)).body).toEqual(WEBP);
    });

    it("acrescenta imagem a quem não tinha, junto com os dados", async () => {
      const { token, id } = await criarCenario();
      await alterar(token, id)
        .field({ titulo: "Nova", descricao: "a\r\nb", concluida: "true", removerImagem: "false" })
        .attach("imagem", PNG, "a.png")
        .expect(200);
      const anotacao = await noBanco(id);
      expect(anotacao).toMatchObject({ titulo: "Nova", descricao: "a\nb", concluida: true });
      expect(await arquivosSalvos()).toEqual([anotacao.imagem]);
    });

    it("remover apaga o arquivo, e remover de novo não é erro", async () => {
      const { token, id } = await criarComImagem();
      for (let vez = 1; vez <= 2; vez++) {
        expect((await alterar(token, id).send({ removerImagem: true }).expect(200)).body.versaoImagem).toBeNull();
      }
      expect((await noBanco(id)).imagem).toBeNull();
      expect(await arquivosSalvos()).toEqual([]);
    });

    it("alterar só os dados não mexe na imagem", async () => {
      const { token, id, arquivo } = await criarComImagem();
      await alterar(token, id).field("titulo", "Outro").expect(200);
      expect((await noBanco(id)).imagem).toBe(arquivo);
      expect(await arquivosSalvos()).toEqual([arquivo]);
    });

    it.each([
      ["imagem nova e remoção juntas", (r: request.Test) => r.field("removerImagem", "true").attach("imagem", JPG, "b.jpg"), 400],
      ["arquivo que não é imagem", (r: request.Test) => r.attach("imagem", Buffer.from("texto"), "b.png"), 400],
      ["imagem acima de 5 MB", (r: request.Test) => r.attach("imagem", Buffer.alloc(5 * 1024 * 1024 + 1), "b.png"), 413],
    ])("%s: recusa no campo da imagem e mantém a atual", async (_caso, montar, status) => {
      const { token, id, arquivo } = await criarComImagem();
      const res = await montar(alterar(token, id)).expect(status);
      expect(res.body.details).toMatchObject([{ path: "imagem" }]);
      expect((await noBanco(id)).imagem).toBe(arquivo);
      expect(await arquivosSalvos()).toEqual([arquivo]);
    });

    it("se o banco falhar, apaga o arquivo novo e mantém o antigo", async () => {
      const { token, id, arquivo } = await criarComImagem();
      const falha = vi.spyOn(prisma.anotacao, "updateManyAndReturn").mockRejectedValueOnce(new Error("banco fora do ar"));
      const res = await alterar(token, id).attach("imagem", JPG, "b.jpg").expect(500);
      expect(falha).toHaveBeenCalledOnce();
      falha.mockRestore();

      expect(res.body).toEqual({ statusCode: 500, code: "INTERNAL_ERROR", message: "Erro interno" });
      expect((await noBanco(id)).imagem).toBe(arquivo);
      expect(await arquivosSalvos()).toEqual([arquivo]);
    });

    it("trocas e remoções simultâneas deixam no disco só o arquivo em uso", async () => {
      const { token, id } = await criarComImagem();
      const respostas = await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          i % 4 === 3
            ? alterar(token, id).send({ removerImagem: true })
            : alterar(token, id).attach("imagem", i % 2 ? JPG : PNG, "x.png"),
        ),
      );
      expect(respostas.map((r) => r.status)).toEqual(Array(8).fill(200));
      const { imagem } = await noBanco(id);
      expect(await arquivosSalvos()).toEqual(imagem ? [imagem] : []);
    });

    it("excluir durante uma troca não deixa arquivo órfão", async () => {
      const { token, id } = await criarComImagem();
      const [troca] = await Promise.all([alterar(token, id).attach("imagem", JPG, "b.jpg"), excluir(token, id).expect(204)]);
      expect([200, 404]).toContain(troca.status);
      expect(await arquivosSalvos()).toEqual([(await noBanco(id)).imagem]);
    });
  });

  describe("DELETE /anotacoes/:id", () => {
    it("some de toda a api, mas a anotação e o arquivo continuam guardados", async () => {
      const { usuario, token, id, arquivo } = await criarComImagem();
      const outra = await criarAnotacao(prisma, usuario.id, { titulo: "Fica" });

      const res = await excluir(token, id).expect(204);

      expect(res.text).toBe("");
      await ver(token, id).expect(404);
      await pedir("get", `/anotacoes/${id}/imagem`, token).expect(404);
      const lista = (await pedir("get", "/anotacoes", token).expect(200)).body;
      expect(lista).toMatchObject({ anotacoes: [{ id: outra.id }], total: 1 });
      expect(await noBanco(id)).toMatchObject({ titulo: "Férias", imagem: arquivo, deletadoEm: expect.any(Date) });
      expect(await arquivosSalvos()).toEqual([arquivo]);
    });

    it("excluir de novo responde 404 e mantém a data da primeira vez", async () => {
      const { token, id } = await criarCenario();
      await excluir(token, id).expect(204);
      const { deletadoEm } = await noBanco(id);
      await excluir(token, id).expect(404, NAO_ENCONTRADA);
      expect((await noBanco(id)).deletadoEm).toEqual(deletadoEm);
    });
  });
});
