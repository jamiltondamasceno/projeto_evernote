import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { API_URL } from "@/mocks/api-url";
import { server } from "@/mocks/server";

import { GET } from "../route";

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => ({ value: "token-valido" }) }),
}));

const ID = "00000000-0000-7000-8000-000000000001";
const abrir = (id = ID) => GET(new Request("http://web.test"), { params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("GET /anotacoes/[id]/imagem", () => {
  it("repassa a imagem com a sessão da pessoa, sem deixar guardar em cache", async () => {
    server.use(
      http.get(`${API_URL}/anotacoes/${ID}/imagem`, ({ request }) =>
        request.headers.get("authorization") === "Bearer token-valido"
          ? new HttpResponse("bytes", { headers: { "content-type": "image/png", "x-interno": "1" } })
          : new HttpResponse(null, { status: 401 }),
      ),
    );

    const resposta = await abrir();

    expect(resposta.status).toBe(200);
    expect(Object.fromEntries(resposta.headers)).toEqual({
      "content-type": "image/png",
      "cache-control": "private, no-store",
    });
    expect(await resposta.text()).toBe("bytes");
  });

  it.each([
    [401, 401],
    [404, 404],
    [500, 502],
  ])("quando a api responde %i, responde %i sem corpo", async (daApi, esperado) => {
    server.use(
      http.get(`${API_URL}/anotacoes/${ID}/imagem`, () =>
        HttpResponse.json({ statusCode: daApi, code: "X", message: "interno" }, { status: daApi }),
      ),
    );
    const resposta = await abrir();
    expect(resposta.status).toBe(esperado);
    expect(await resposta.text()).toBe("");
    expect(resposta.headers.get("cache-control")).toBe("private, no-store");
  });

  it("responde 502 com a api fora do ar", async () => {
    server.use(http.get(`${API_URL}/anotacoes/${ID}/imagem`, () => HttpResponse.error()));
    expect((await abrir()).status).toBe(502);
  });

  it.each(["abc", "../usuario"])("responde 404 para o id %s, sem chamar a api", async (id) => {
    expect((await abrir(id)).status).toBe(404);
  });
});
