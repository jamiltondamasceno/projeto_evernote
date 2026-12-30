import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API_URL } from "@/mocks/api-url";
import { server } from "@/mocks/server";

import { buscarAnotacao } from "../consultas";

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => ({ value: "token-valido" }) }),
}));

const ID = "00000000-0000-7000-8000-000000000001";
const responder = (status: number, corpo: object) =>
  server.use(http.get(`${API_URL}/anotacoes/${ID}`, () => HttpResponse.json(corpo, { status })));
const erro = (status: number) => ({ statusCode: status, code: "X", message: "x" });

describe("buscarAnotacao", () => {
  it("devolve a anotação", async () => {
    const anotacao = {
      id: ID,
      titulo: "Compras",
      descricao: "Leite\nPão",
      concluida: false,
      versaoImagem: "abc",
      criadoEm: "2026-01-01T12:00:00.000Z",
      atualizadoEm: "2026-01-02T12:00:00.000Z",
    };
    responder(200, anotacao);
    await expect(buscarAnotacao(ID)).resolves.toEqual(anotacao);
  });

  it("mostra a página 404 quando a api responde 404", async () => {
    responder(404, erro(404));
    await expect(buscarAnotacao(ID)).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  });

  it.each(["abc", "../autenticacao/usuario", ""])("mostra a página 404 para o id %j, sem chamar a api", async (id) => {
    await expect(buscarAnotacao(id)).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  });

  it("leva a /entrar quando a sessão acabou", async () => {
    responder(401, erro(401));
    await expect(buscarAnotacao(ID)).rejects.toMatchObject({ digest: expect.stringContaining("/entrar") });
  });

  it("repassa as outras falhas, que não são 404", async () => {
    responder(500, erro(500));
    await expect(buscarAnotacao(ID)).rejects.toMatchObject({ name: "ApiRequestError" });
  });
});
