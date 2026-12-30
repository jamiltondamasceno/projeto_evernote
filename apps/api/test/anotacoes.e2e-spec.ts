import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { createTestApp } from "./support/app.js";
import { criarAnotacao } from "./support/factories/index.js";
import { criarSessao } from "./support/sessao.js";

describe("GET /anotacoes (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ultimoIp = 0;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  // Um IP por pedido, para o limite geral de requisições não interferir.
  const listar = (token: string, consulta: object = {}) =>
    request(app.getHttpServer())
      .get("/anotacoes")
      .query(consulta)
      .set("x-forwarded-for", `198.51.100.${++ultimoIp}`)
      .auth(token, { type: "bearer" });
  const titulos = (corpo: { anotacoes: { titulo: string }[] }) => corpo.anotacoes.map((a) => a.titulo);
  const ids = (corpo: { anotacoes: { id: string }[] }) => corpo.anotacoes.map((a) => a.id);

  it("sem token responde 401", async () => {
    const res = await request(app.getHttpServer()).get("/anotacoes").expect(401);
    expect(res.body).toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("devolve lista vazia para quem não tem anotações", async () => {
    const { token } = await criarSessao(app);
    await listar(token).expect(200, { anotacoes: [], total: 0 });
  });

  it("devolve só os campos do card, com o começo da descrição", async () => {
    const { usuario, token } = await criarSessao(app);
    const { id } = await criarAnotacao(prisma, usuario.id, {
      titulo: "Compras",
      descricao: "x".repeat(5_000),
      concluida: true,
      imagem: "nome-interno.png",
      criadoEm: new Date("2026-05-10T12:00:00Z"),
    });

    await listar(token).expect(200, {
      anotacoes: [
        {
          id,
          titulo: "Compras",
          concluida: true,
          versaoImagem: "nome-int",
          resumo: "x".repeat(300),
          criadoEm: "2026-05-10T12:00:00.000Z",
        },
      ],
      total: 1,
    });
  });

  it("uma pessoa nunca vê as anotações de outra, nem na busca nem informando o id dela", async () => {
    const ana = await criarSessao(app);
    const bia = await criarSessao(app);
    await criarAnotacao(prisma, ana.usuario.id, { titulo: "Segredo da Ana" });
    await criarAnotacao(prisma, bia.usuario.id, { titulo: "Segredo da Bia" });

    for (const consulta of [{}, { busca: "segredo" }, { busca: "Ana", usuarioId: ana.usuario.id }, { pagina: 2 }]) {
      const res = await listar(bia.token, consulta).expect(200);
      expect(titulos(res.body)).not.toContain("Segredo da Ana");
    }
    const daBia = await listar(bia.token, { usuarioId: ana.usuario.id }).expect(200);
    expect(daBia.body).toMatchObject({ anotacoes: [{ titulo: "Segredo da Bia" }], total: 1 });
    expect(titulos((await listar(ana.token).expect(200)).body)).toEqual(["Segredo da Ana"]);
  });

  it("não lista nem conta anotação excluída", async () => {
    const { usuario, token } = await criarSessao(app);
    await criarAnotacao(prisma, usuario.id, { titulo: "Ativa" });
    await criarAnotacao(prisma, usuario.id, { titulo: "Excluída", deletadoEm: new Date() });

    const res = await listar(token).expect(200);
    expect(titulos(res.body)).toEqual(["Ativa"]);
    expect(res.body.total).toBe(1);
  });

  it("ordena da mais recente para a mais antiga", async () => {
    const { usuario, token } = await criarSessao(app);
    for (const dia of ["02", "03", "01"]) {
      await criarAnotacao(prisma, usuario.id, { titulo: dia, criadoEm: new Date(`2026-01-${dia}T12:00:00Z`) });
    }
    expect(titulos((await listar(token).expect(200)).body)).toEqual(["03", "02", "01"]);
  });

  it("pagina de 20 em 20 sem repetir nem perder itens, mesmo com datas iguais", async () => {
    const { usuario, token } = await criarSessao(app);
    const criadoEm = new Date("2026-01-01T12:00:00Z");
    await prisma.anotacao.createMany({
      data: Array.from({ length: 45 }, (_, i) => ({ usuarioId: usuario.id, titulo: `Nota ${i}`, criadoEm })),
    });

    const paginas = [];
    for (const pagina of [1, 2, 3, 4]) paginas.push((await listar(token, { pagina }).expect(200)).body);

    expect(paginas.map((p) => p.anotacoes.length)).toEqual([20, 20, 5, 0]);
    expect(paginas.map((p) => p.total)).toEqual([45, 45, 45, 45]);
    expect(new Set(paginas.flatMap(ids)).size).toBe(45);
  });

  describe("busca", () => {
    it("procura só no título, sem diferenciar maiúsculas, e conta só os resultados", async () => {
      const { usuario, token } = await criarSessao(app);
      await criarAnotacao(prisma, usuario.id, { titulo: "REUNIÃO de equipe" });
      await criarAnotacao(prisma, usuario.id, { titulo: "Pauta da reunião" });
      await criarAnotacao(prisma, usuario.id, { titulo: "Compras", descricao: "Comprar antes da reunião" });

      const res = await listar(token, { busca: " Reunião " }).expect(200);
      expect(titulos(res.body).sort()).toEqual(["Pauta da reunião", "REUNIÃO de equipe"]);
      expect(res.body.total).toBe(2);
    });

    it.each([
      ["%", "Meta de 100%"],
      ["_", "nome_do_arquivo"],
      ["\\", "Pasta C:\\Projetos"],
      ["'", "Copo d'água"],
    ])("trata %s como texto comum", async (busca, titulo) => {
      const { usuario, token } = await criarSessao(app);
      await criarAnotacao(prisma, usuario.id, { titulo });
      await criarAnotacao(prisma, usuario.id, { titulo: "Outra anotação" });

      expect(titulos((await listar(token, { busca }).expect(200)).body)).toEqual([titulo]);
    });

    it("vazia lista tudo", async () => {
      const { usuario, token } = await criarSessao(app);
      await criarAnotacao(prisma, usuario.id);
      expect((await listar(token, { busca: "", pagina: "" }).expect(200)).body.total).toBe(1);
    });
  });

  it.each([
    [{ pagina: "0" }, "pagina"],
    [{ pagina: "abc" }, "pagina"],
    [{ pagina: "10001" }, "pagina"],
    [{ busca: "a".repeat(121) }, "busca"],
    [{ busca: "a\0b" }, "busca"],
    [{ busca: ["a", "b"] }, "busca"],
  ])("responde 400 apontando o parâmetro inválido: %j", async (consulta, path) => {
    const { token } = await criarSessao(app);
    const res = await listar(token, consulta).expect(400);
    expect(res.body).toMatchObject({ statusCode: 400, code: "VALIDATION_ERROR", details: [{ path }] });
  });
});
