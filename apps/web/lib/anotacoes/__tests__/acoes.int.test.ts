import type { AnotacaoResumida } from "@app/shared";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { API_URL } from "@/mocks/api-url";
import { server } from "@/mocks/server";

import { carregarMaisAnotacoes } from "../acoes";

// Só o que o Next fornece por requisição é simulado; a api é simulada pelo MSW.
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => ({ value: "token-valido" }), has: () => true }),
}));

const criarAnotacoes = (quantidade: number): AnotacaoResumida[] =>
  Array.from({ length: quantidade }, (_, i) => ({
    id: `00000000-0000-7000-8000-${String(i + 1).padStart(12, "0")}`,
    titulo: `Nota ${i + 1}`,
    resumo: "",
    concluida: false,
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
