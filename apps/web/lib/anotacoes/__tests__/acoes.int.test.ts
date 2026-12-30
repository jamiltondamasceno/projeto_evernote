import type { AnotacaoResumida } from "@app/shared";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { API_URL } from "@/mocks/api-url";
import { server } from "@/mocks/server";

import { carregarMaisAnotacoes, criarAnotacao } from "../acoes";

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
    resumo: "",
    concluida: false,
    temImagem: false,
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

    const mais = await carregarMaisAnotacoes({ busca: "100% nota&", pagina: 2 }, 45);

    expect(mais).toEqual({ anotacoes: anotacoes.slice(20, 40), total: 45, isListaInteira: false });
    expect(new URLSearchParams(consultas[0]).get("busca")).toBe("100% nota&");
  });

  it("relê a lista desde o começo quando o total mudou, para não pular itens", async () => {
    // Eram 45: três da primeira página foram excluídas em outra aba.
    const anotacoes = criarAnotacoes(45).slice(3);
    responderCom(anotacoes);

    const mais = await carregarMaisAnotacoes({ busca: "", pagina: 2 }, 45);

    expect(mais).toEqual({ anotacoes: anotacoes.slice(0, 40), total: 42, isListaInteira: true });
  });

  it("não faz uma chamada por página quando a página pedida vai muito além do fim", async () => {
    responderCom(criarAnotacoes(25));
    await carregarMaisAnotacoes({ busca: "", pagina: 10_000 }, 0);
    expect(consultas).toHaveLength(3);
  });

  it.each([
    [{ busca: "", pagina: 0 }, 45],
    [{ busca: "a".repeat(121), pagina: 2 }, 45],
  ])("recusa consulta inválida sem chamar a api: %j", async (consulta, total) => {
    await expect(carregarMaisAnotacoes(consulta, total)).resolves.toBeNull();
    expect(consultas).toEqual([]);
  });

  it.each([429, 500])("devolve null quando a api responde %i", async (status) => {
    responderErro(status);
    await expect(carregarMaisAnotacoes({ busca: "", pagina: 2 }, 45)).resolves.toBeNull();
  });

  it("devolve null quando a api está fora do ar", async () => {
    server.use(http.get(`${API_URL}/anotacoes`, () => HttpResponse.error()));
    await expect(carregarMaisAnotacoes({ busca: "", pagina: 2 }, 45)).resolves.toBeNull();
  });

  it("leva a /entrar quando a sessão acabou", async () => {
    responderErro(401);
    await expect(carregarMaisAnotacoes({ busca: "", pagina: 2 }, 45)).rejects.toMatchObject({
      digest: expect.stringContaining("/entrar"),
    });
  });
});

describe("criarAnotacao", () => {
  const formulario = (campos: Record<string, string | File>) => {
    const formData = new FormData();
    for (const [nome, valor] of Object.entries(campos)) formData.set(nome, valor);
    return formData;
  };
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
