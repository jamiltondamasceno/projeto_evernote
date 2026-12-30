import type { AnotacaoResumida, FiltrosAnotacoes } from "@app/shared";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { API_URL } from "@/mocks/api-url";
import { server } from "@/mocks/server";

import { carregarMaisAnotacoes, criarAnotacao, definirConclusao, excluirAnotacao, salvarAnotacao } from "../acoes";
import { SEM_FILTROS } from "../filtros";

// Só o que o Next fornece por requisição é simulado; a api é simulada pelo MSW.
const definirCookie = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => ({ value: "token-valido" }), has: () => true, set: definirCookie }),
}));

const criarAnotacoes = (quantidade: number): AnotacaoResumida[] =>
  Array.from({ length: quantidade }, (_, i) => ({
    id: `00000000-0000-7000-8000-${String(i + 1).padStart(12, "0")}`,
    titulo: `Nota ${i + 1}`,
    destaquesTitulo: [],
    resumo: "",
    destaquesResumo: [],
    concluida: false,
    versaoImagem: null,
    criadoEm: "2026-01-01T12:00:00.000Z",
  }));

let consultas: string[];

/** Simula a api com estas anotações, paginadas de 20 em 20. */
function responderCom(anotacoes: AnotacaoResumida[]) {
  server.use(
    http.get(`${API_URL}/anotacoes`, ({ request }) => {
      const { searchParams } = new URL(request.url);
      consultas.push(searchParams.toString());
      const inicio = (Number(searchParams.get("pagina")) - 1) * 20;
      return HttpResponse.json({ anotacoes: anotacoes.slice(inicio, inicio + 20), total: anotacoes.length });
    }),
  );
}
const responderErro = (status: number) =>
  server.use(
    http.get(`${API_URL}/anotacoes`, () => HttpResponse.json({ statusCode: status, code: "X", message: "x" }, { status })),
  );

beforeEach(() => {
  consultas = [];
  definirCookie.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("carregarMaisAnotacoes", () => {
  it("devolve só a página seguinte quando o total não mudou", async () => {
    const anotacoes = criarAnotacoes(45);
    responderCom(anotacoes);

    const mais = await carregarMaisAnotacoes(
      { busca: "100% nota&", situacao: "ativas" },
      { quantidade: 20, total: 45 },
    );

    expect(mais).toEqual({ anotacoes: anotacoes.slice(20, 40), total: 45, isListaInteira: false });
    expect(consultas).toHaveLength(1);
    expect(Object.fromEntries(new URLSearchParams(consultas[0]))).toEqual({
      busca: "100% nota&",
      situacao: "ativas",
      pagina: "2",
    });
  });

  it("relê também a página incompleta quando anotações saíram da tela, para não pular nenhuma", async () => {
    // Eram 45 e 20 na tela: duas foram concluídas, saíram do filtro e as seguintes andaram.
    const anotacoes = criarAnotacoes(45).slice(2);
    responderCom(anotacoes);

    const mais = await carregarMaisAnotacoes(SEM_FILTROS, { quantidade: 18, total: 43 });

    expect(mais).toEqual({ anotacoes: anotacoes.slice(0, 40), total: 43, isListaInteira: false });
  });

  it("começa pela primeira página quando não sobrou nenhuma na tela", async () => {
    const anotacoes = criarAnotacoes(5);
    responderCom(anotacoes);
    const mais = await carregarMaisAnotacoes(SEM_FILTROS, { quantidade: 0, total: 5 });
    expect(mais).toEqual({ anotacoes, total: 5, isListaInteira: false });
  });

  it("relê a lista desde o começo quando o total mudou, para não pular itens", async () => {
    // Eram 45: três da primeira página foram excluídas em outra aba.
    const anotacoes = criarAnotacoes(45).slice(3);
    responderCom(anotacoes);

    const mais = await carregarMaisAnotacoes(SEM_FILTROS, { quantidade: 20, total: 45 });

    expect(mais).toEqual({ anotacoes: anotacoes.slice(0, 40), total: 42, isListaInteira: true });
  });

  it("não faz uma chamada por página quando a página pedida vai muito além do fim", async () => {
    responderCom(criarAnotacoes(25));
    await carregarMaisAnotacoes(SEM_FILTROS, { quantidade: 199_980, total: 0 });
    expect(consultas).toHaveLength(3);
  });

  it.each([
    [SEM_FILTROS, 200_000],
    [SEM_FILTROS, Number.NaN],
    [{ busca: "a".repeat(121), situacao: "todas" }, 20],
    [{ busca: "", situacao: "arquivadas" }, 20],
  ])("recusa consulta inválida sem chamar a api: %j, %d", async (filtros, quantidade) => {
    await expect(
      carregarMaisAnotacoes(filtros as FiltrosAnotacoes, { quantidade, total: 45 }),
    ).resolves.toBeNull();
    expect(consultas).toEqual([]);
  });

  it.each([429, 500])("devolve null quando a api responde %i", async (status) => {
    responderErro(status);
    await expect(carregarMaisAnotacoes(SEM_FILTROS, { quantidade: 20, total: 45 })).resolves.toBeNull();
  });

  it("devolve null quando a api está fora do ar", async () => {
    server.use(http.get(`${API_URL}/anotacoes`, () => HttpResponse.error()));
    await expect(carregarMaisAnotacoes(SEM_FILTROS, { quantidade: 20, total: 45 })).resolves.toBeNull();
  });

  it("leva a /entrar quando a sessão acabou", async () => {
    responderErro(401);
    await expect(carregarMaisAnotacoes(SEM_FILTROS, { quantidade: 20, total: 45 })).rejects.toMatchObject({
      digest: expect.stringContaining("/entrar"),
    });
  });
});

const formulario = (campos: Record<string, string | File>) => {
  const formData = new FormData();
  for (const [nome, valor] of Object.entries(campos)) formData.set(nome, valor);
  return formData;
};

describe("criarAnotacao", () => {
  const imagem = new File(["conteudo"], "férias na praia.png", { type: "image/png" });
  const responder = (status: number, corpo: object) =>
    server.use(http.post(`${API_URL}/anotacoes`, () => HttpResponse.json(corpo, { status })));

  it("envia os campos validados com a sessão, deixa o aviso e volta ao painel", async () => {
    let recebido: FormData | undefined;
    let autorizacao: string | null = null;
    server.use(
      http.post(`${API_URL}/anotacoes`, async ({ request }) => {
        autorizacao = request.headers.get("authorization");
        recebido = await request.formData();
        return HttpResponse.json({ id: "00000000-0000-7000-8000-000000000001" }, { status: 201 });
      }),
    );

    const envio = criarAnotacao(formulario({ titulo: " Compras ", descricao: "a\r\nb", concluida: "true", imagem }));

    await expect(envio).rejects.toMatchObject({ digest: expect.stringMatching(/;\/anotacoes;/) });
    expect(autorizacao).toBe("Bearer token-valido");
    expect(recebido?.get("titulo")).toBe("Compras");
    expect(recebido?.get("concluida")).toBe("true");
    // O nome original do arquivo não sai do Next.
    const enviada = recebido?.get("imagem") as File;
    expect([enviada.name, await enviada.text()]).toEqual(["imagem", "conteudo"]);
    expect(definirCookie).toHaveBeenCalledWith("aviso", "anotacao-criada", expect.anything());
  });

  it("não envia o arquivo vazio que o navegador manda quando não há escolha", async () => {
    let campos: string[] = [];
    server.use(
      http.post(`${API_URL}/anotacoes`, async ({ request }) => {
        campos = [...(await request.formData()).keys()];
        return HttpResponse.json({ id: "00000000-0000-7000-8000-000000000001" }, { status: 201 });
      }),
    );
    await expect(criarAnotacao(formulario({ titulo: "x", imagem: new File([], "") }))).rejects.toThrow();
    expect(campos).toEqual(["titulo", "descricao", "concluida"]);
  });

  it("aponta o campo inválido sem chamar a api", async () => {
    await expect(criarAnotacao(formulario({ titulo: " " }))).resolves.toEqual({ erros: { titulo: "Informe o título" } });
  });

  it.each([400, 413])("mostra no campo da imagem o erro %i da api", async (status) => {
    const detalhe = { path: "imagem", message: "Envie uma imagem JPG, PNG ou WebP" };
    responder(status, { statusCode: status, code: "X", message: "x", details: [detalhe] });
    await expect(criarAnotacao(formulario({ titulo: "x", imagem }))).resolves.toEqual({
      erros: { imagem: detalhe.message },
    });
    expect(definirCookie).not.toHaveBeenCalled();
  });

  it("com a sessão encerrada, avisa em vez de sair da tela e perder o texto", async () => {
    responder(401, { statusCode: 401, code: "UNAUTHENTICATED", message: "x" });
    const { mensagem } = await criarAnotacao(formulario({ titulo: "x" }));
    expect(mensagem).toContain("Sua sessão terminou");
  });

  it.each([
    ["500", { statusCode: 500, code: "INTERNAL_ERROR", message: "Erro interno" }],
    ["400 sem campo conhecido", { statusCode: 400, code: "X", message: "x", details: [{ path: "", message: "técnica" }] }],
  ])("mostra uma mensagem geral quando a api responde %s", async (_caso, corpo) => {
    responder(corpo.statusCode, corpo);
    await expect(criarAnotacao(formulario({ titulo: "x" }))).resolves.toEqual({
      mensagem: "Não foi possível salvar agora. Tente de novo em instantes.",
    });
  });
});

describe("ações sobre uma anotação", () => {
  const ID = "00000000-0000-7000-8000-000000000001";
  const ROTA = `${API_URL}/anotacoes/${ID}`;
  const NAO_ENCONTRADA = "Esta anotação não foi encontrada. Ela pode ter sido excluída.";
  const ANOTACAO = {
    id: ID,
    titulo: "x",
    descricao: "",
    concluida: true,
    versaoImagem: null,
    criadoEm: "2026-01-01T12:00:00.000Z",
    atualizadoEm: "2026-01-01T12:00:00.000Z",
  };
  const falhar = (status: number) =>
    server.use(
      http.all(ROTA, () => HttpResponse.json({ statusCode: status, code: "X", message: "Aguarde" }, { status })),
    );

  describe("salvarAnotacao", () => {
    let recebido: Record<string, FormDataEntryValue>;
    beforeEach(() => {
      server.use(
        http.patch(ROTA, async ({ request }) => {
          recebido = Object.fromEntries(await request.formData());
          return HttpResponse.json(ANOTACAO);
        }),
      );
    });

    it("envia também a caixa desmarcada, avisa e troca o formulário pela anotação", async () => {
      await expect(salvarAnotacao(ID, formulario({ titulo: " Feira ", descricao: "" }))).rejects.toMatchObject({
        digest: expect.stringContaining(`;replace;/anotacoes/${ID};`),
      });
      expect(recebido).toEqual({ titulo: "Feira", descricao: "", concluida: "false" });
      expect(definirCookie).toHaveBeenCalledWith("aviso", "anotacao-salva", expect.anything());
    });

    it("pede a remoção da imagem, a não ser que venha uma nova", async () => {
      const campos = { titulo: "x", removerImagem: "true" };
      await expect(salvarAnotacao(ID, formulario(campos))).rejects.toThrow();
      expect(recebido.removerImagem).toBe("true");

      const imagem = new File(["conteudo"], "a.png", { type: "image/png" });
      await expect(salvarAnotacao(ID, formulario({ ...campos, imagem }))).rejects.toThrow();
      expect(Object.keys(recebido)).toEqual(["titulo", "descricao", "concluida", "imagem"]);
    });

    it("explica quando a anotação foi excluída em outro lugar", async () => {
      falhar(404);
      await expect(salvarAnotacao(ID, formulario({ titulo: "x" }))).resolves.toEqual({ mensagem: NAO_ENCONTRADA });
    });
  });

  it.each([true, false])("definirConclusao(%s) envia só o estado desejado, sem recarregar a tela", async (concluida) => {
    let corpo: unknown;
    server.use(
      http.patch(ROTA, async ({ request }) => {
        corpo = await request.json();
        return HttpResponse.json(ANOTACAO);
      }),
    );
    await expect(definirConclusao(ID, concluida)).resolves.toEqual({});
    expect(corpo).toEqual({ concluida });
    // Gravar cookie faria o Next refazer a lista e perder as páginas carregadas.
    expect(definirCookie).not.toHaveBeenCalled();
  });

  it("excluirAnotacao avisa e volta ao painel sem deixar a anotação no histórico", async () => {
    server.use(http.delete(ROTA, () => new HttpResponse(null, { status: 204 })));
    await expect(excluirAnotacao(ID)).rejects.toMatchObject({ digest: expect.stringContaining(";replace;/anotacoes;") });
    expect(definirCookie).toHaveBeenCalledWith("aviso", "anotacao-excluida", expect.anything());
  });

  describe.each([
    ["definirConclusao", (id: string) => definirConclusao(id, true), "Não foi possível mudar a situação"],
    ["excluirAnotacao", excluirAnotacao, "Não foi possível excluir agora"],
  ])("%s", (_nome, executar, erroGeral) => {
    it.each([
      [404, NAO_ENCONTRADA],
      [429, "Aguarde"],
      [500, erroGeral],
    ])("explica o erro %i da api", async (status, mensagem) => {
      falhar(status);
      const { erro } = await executar(ID);
      expect(erro).toContain(mensagem);
      expect(definirCookie).not.toHaveBeenCalled();
    });

    it("com a sessão encerrada, leva a /entrar", async () => {
      falhar(401);
      await expect(executar(ID)).rejects.toMatchObject({ digest: expect.stringContaining("/entrar") });
    });

    // Sem handler para o endereço, qualquer chamada à api falharia o teste.
    it("recusa id inválido sem chamar a api", async () => {
      expect(await executar("../autenticacao/usuario")).toHaveProperty("erro");
    });
  });
});
