import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { API_URL } from "@/mocks/api-url";
import { server } from "@/mocks/server";

import { ApiRequestError, apiFetch } from "../client";

const API = API_URL;
const healthSchema = z.object({ status: z.literal("ok") });

describe("apiFetch", () => {
  it("devolve a resposta validada pelo schema", async () => {
    server.use(http.get(`${API}/health`, () => HttpResponse.json({ status: "ok" })));
    await expect(apiFetch("/health", healthSchema)).resolves.toEqual({ status: "ok" });
  });

  it("lança ApiRequestError com o envelope de erro da api", async () => {
    server.use(
      http.get(`${API}/health`, () =>
        HttpResponse.json({ statusCode: 401, code: "UNAUTHENTICATED", message: "Autenticação necessária" }, { status: 401 }),
      ),
    );
    const error = await apiFetch("/health", healthSchema).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect((error as ApiRequestError).body.code).toBe("UNAUTHENTICATED");
  });

  it("envia o token e o IP do cliente nos cabeçalhos", async () => {
    let recebidos: Headers | undefined;
    server.use(
      http.get(`${API}/health`, ({ request }) => {
        recebidos = request.headers;
        return HttpResponse.json({ status: "ok" });
      }),
    );
    await apiFetch("/health", healthSchema, { token: "abc", clientIp: "203.0.113.7" });
    expect(recebidos?.get("authorization")).toBe("Bearer abc");
    expect(recebidos?.get("x-forwarded-for")).toBe("203.0.113.7");
  });

  it("falha quando a resposta não segue o contrato", async () => {
    server.use(http.get(`${API}/health`, () => HttpResponse.json({ status: "quebrado" })));
    await expect(apiFetch("/health", healthSchema)).rejects.toThrow();
  });

  it("não mascara erro fora do envelope", async () => {
    server.use(http.get(`${API}/health`, () => new HttpResponse("falhou", { status: 502 })));
    const error = await apiFetch("/health", healthSchema).catch((e: unknown) => e);
    expect((error as ApiRequestError).body).toMatchObject({ statusCode: 502, code: "INTERNAL_ERROR" });
  });

  it("estoura o prazo quando a api não responde", async () => {
    server.use(
      http.get(`${API}/health`, async () => {
        await delay("infinite");
        return HttpResponse.json({ status: "ok" });
      }),
    );
    const error = await apiFetch("/health", healthSchema, { timeoutMs: 50 }).catch((e: unknown) => e);
    expect((error as Error).name).toBe("TimeoutError");
  });

  it.each(["https://outro.example/health", "//outro.example/health", "health"])(
    "recusa caminho que não é da própria api: %s",
    async (path) => {
      await expect(apiFetch(path, healthSchema)).rejects.toThrow(/apenas caminhos da própria api/);
    },
  );
});
