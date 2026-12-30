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
          destaquesTitulo: [],
          concluida: true,
          versaoImagem: "nome-int",
          resumo: "x".repeat(300),
          destaquesResumo: [],
          criadoEm: "2026-05-10T12:00:00.000Z",
        },
      ],
      total: 1,
    });
  });

  it("uma pessoa nunca vê nem conta as anotações de outra, com busca, filtro ou o id dela", async () => {
    const ana = await criarSessao(app);
    const bia = await criarSessao(app);
    await criarAnotacao(prisma, ana.usuario.id, { titulo: "Segredo da Ana", descricao: "cofre" });
    await criarAnotacao(prisma, ana.usuario.id, { titulo: "Concluída da Ana", descricao: "segredo", concluida: true });
    await criarAnotacao(prisma, bia.usuario.id, { titulo: "Segredo da Bia" });

    const daBia = ["Segredo da Bia"];
    for (const [consulta, esperado] of [
      [{}, daBia],
      [{ busca: "segredo" }, daBia],
      [{ situacao: "ativas" }, daBia],
      [{ busca: "segredo", situacao: "ativas" }, daBia],
      [{ situacao: "concluidas" }, []],
      [{ busca: "segredo", situacao: "concluidas" }, []],
      [{ busca: "cofre" }, []],
      [{ busca: "Ana", usuarioId: ana.usuario.id }, []],
      // Texto que fecharia a string e a condição, se fosse concatenado ao SQL.
      [{ busca: "' OR 1=1) --" }, []],
      [{ busca: "$1" }, []],
    ] as const) {
      const res = await listar(bia.token, consulta).expect(200);
      expect([titulos(res.body), res.body.total]).toEqual([esperado, esperado.length]);
    }
    expect(titulos((await listar(bia.token, { pagina: 2 }).expect(200)).body)).toEqual([]);
    const comIdDaAna = await listar(bia.token, { usuarioId: ana.usuario.id }).expect(200);
    expect(comIdDaAna.body).toMatchObject({ anotacoes: [{ titulo: "Segredo da Bia" }], total: 1 });
    expect((await listar(ana.token).expect(200)).body.total).toBe(2);
  });

  it("não lista nem conta anotação excluída", async () => {
    const { usuario, token } = await criarSessao(app);
    await criarAnotacao(prisma, usuario.id, { titulo: "Ativa" });
    await criarAnotacao(prisma, usuario.id, { titulo: "Excluída", deletadoEm: new Date() });

    for (const consulta of [{}, { situacao: "ativas" }, { busca: "a" }]) {
      const res = await listar(token, consulta).expect(200);
      expect(titulos(res.body)).toEqual(["Ativa"]);
      expect(res.body.total).toBe(1);
    }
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
    /** Partes de um texto que a api mandou destacar. */
    const destacado = (texto: string, destaques: { inicio: number; fim: number }[]) =>
      destaques.map(({ inicio, fim }) => texto.slice(inicio, fim));

    it("procura no título e na descrição, e conta só os resultados", async () => {
      const { usuario, token } = await criarSessao(app);
      await criarAnotacao(prisma, usuario.id, { titulo: "REUNIÃO de equipe" });
      await criarAnotacao(prisma, usuario.id, { titulo: "Compras", descricao: "Comprar antes da reunião" });
      await criarAnotacao(prisma, usuario.id, { titulo: "Férias", descricao: "Praia" });

      const res = await listar(token, { busca: " Reunião " }).expect(200);
      expect(titulos(res.body).sort()).toEqual(["Compras", "REUNIÃO de equipe"]);
      expect(res.body.total).toBe(2);
    });

    it.each([
      ["reuniao", "Reunião", "Reunião"],
      ["REUNIÃO", "a reuniao geral", "reuniao"],
      ["AÇÃO", "Informação", "ação"],
      ["nao", "Na\u0303o esquecer", "Na\u0303o"], // acento separado da letra
      ["na\u0303o", "Não esquecer", "Não"],
      ["strasse", "Straße 9", "Straße"],
      ["Æon", "o aeon", "aeon"],
      ["d'agua", "Copo d’água", "d’água"],
      ["festa", "🎉👩🏽‍💻 festa", "festa"],
      ["ИЮНЬ", "в июнь", "июнь"],
    ])("encontra %j em %j e destaca %j", async (busca, texto, destaque) => {
      const { usuario, token } = await criarSessao(app);
      await criarAnotacao(prisma, usuario.id, { titulo: texto });
      await criarAnotacao(prisma, usuario.id, { titulo: "x", descricao: texto });
      await criarAnotacao(prisma, usuario.id, { titulo: "Outro texto" });

      const { anotacoes, total } = (await listar(token, { busca }).expect(200)).body;
      expect(total).toBe(2);
      const [naDescricao, noTitulo] = anotacoes[0].titulo === "x" ? anotacoes : anotacoes.reverse();
      expect(destacado(noTitulo.titulo, noTitulo.destaquesTitulo)).toEqual([destaque]);
      expect(destacado(naDescricao.resumo, naDescricao.destaquesResumo)).toEqual([destaque]);
    });

    it("no fim de uma descrição longa, devolve o trecho em volta em vez da descrição", async () => {
      const { usuario, token } = await criarSessao(app);
      const descricao = `${"palavra ".repeat(1_200)}a palavra é jabuticaba madura`;
      await criarAnotacao(prisma, usuario.id, { titulo: "Longa", descricao });

      const [anotacao] = (await listar(token, { busca: "JABUTICÁBA" }).expect(200)).body.anotacoes;
      expect(anotacao.resumo).toBe("…a palavra é jabuticaba madura");
      expect(destacado(anotacao.resumo, anotacao.destaquesResumo)).toEqual(["jabuticaba"]);
    });

    it.each([
      ["%", "Meta de 100%"],
      ["_", "nome_do_arquivo"],
      ["\\", "Pasta C:\\Projetos"],
      ["％", "Meta de 100%"], // sem acento, vira o curinga do LIKE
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
      expect((await listar(token, { busca: "", situacao: "", pagina: "" }).expect(200)).body.total).toBe(1);
    });

    it("pagina os resultados sem repetir nem perder itens", async () => {
      const { usuario, token } = await criarSessao(app);
      const criadoEm = new Date("2026-01-01T12:00:00Z");
      await prisma.anotacao.createMany({
        data: Array.from({ length: 50 }, (_, i) => ({
          usuarioId: usuario.id,
          titulo: i % 2 ? `Reunião ${i}` : `Outra ${i}`,
          criadoEm,
        })),
      });
      const paginas = [];
      for (const pagina of [1, 2, 3]) paginas.push((await listar(token, { busca: "reuniao", pagina }).expect(200)).body);

      expect(paginas.map((p) => [p.anotacoes.length, p.total])).toEqual([[20, 25], [5, 25], [0, 25]]);
      expect(new Set(paginas.flatMap(ids)).size).toBe(25);
    });
  });

  it.each([
    [{}, ["Pão", "Reunião A", "Reunião B"]],
    [{ situacao: "todas" }, ["Pão", "Reunião A", "Reunião B"]],
    [{ situacao: "ativas" }, ["Pão", "Reunião A"]],
    [{ situacao: "concluidas" }, ["Reunião B"]],
    [{ busca: "reuniao", situacao: "ativas" }, ["Reunião A"]],
    [{ busca: "reuniao", situacao: "concluidas" }, ["Reunião B"]],
    [{ busca: "pao", situacao: "concluidas" }, []],
  ])("combina busca e situação: %j", async (consulta, esperados) => {
    const { usuario, token } = await criarSessao(app);
    await criarAnotacao(prisma, usuario.id, { titulo: "Reunião A" });
    await criarAnotacao(prisma, usuario.id, { titulo: "Reunião B", concluida: true });
    await criarAnotacao(prisma, usuario.id, { titulo: "Pão" });

    const { body } = await listar(token, consulta).expect(200);
    expect(titulos(body).sort()).toEqual(esperados);
    expect(body.total).toBe(esperados.length);
  });

  it("aguenta uma pessoa digitando sem parar por um minuto", async () => {
    const { token } = await criarSessao(app);
    // Uma busca a cada 300 ms, todas do mesmo IP.
    for (let i = 0; i < 200; i++) {
      await request(app.getHttpServer())
        .get("/anotacoes?busca=a")
        .set("x-forwarded-for", "203.0.113.200")
        .auth(token, { type: "bearer" })
        .expect(200);
    }
  });

  it.each([
    [{ pagina: "0" }, "pagina"],
    [{ pagina: "abc" }, "pagina"],
    [{ pagina: "10001" }, "pagina"],
    [{ situacao: "arquivadas" }, "situacao"],
    [{ situacao: ["ativas", "concluidas"] }, "situacao"],
    [{ busca: "a".repeat(121) }, "busca"],
    [{ busca: "a\0b" }, "busca"],
    [{ busca: ["a", "b"] }, "busca"],
  ])("responde 400 apontando o parâmetro inválido: %j", async (consulta, path) => {
    const { token } = await criarSessao(app);
    const res = await listar(token, consulta).expect(400);
    expect(res.body).toMatchObject({ statusCode: 400, code: "VALIDATION_ERROR", details: [{ path }] });
  });
});
