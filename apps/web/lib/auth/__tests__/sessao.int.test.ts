import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { API_URL } from "@/mocks/api-url";
import { server } from "@/mocks/server";

import { cadastrar, entrar, sair } from "../acoes";
import { exigirUsuario, obterUsuario } from "../sessao";

// Só o que o Next fornece por requisição é simulado; a api é simulada pelo MSW.
const navegador = vi.hoisted(() => ({ cookies: new Map<string, { value: string; opcoes?: object }>() }));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
  cookies: async () => ({
    get: (nome: string) => navegador.cookies.get(nome),
    has: (nome: string) => navegador.cookies.has(nome),
    set: (nome: string, value: string, opcoes: object) => navegador.cookies.set(nome, { value, opcoes }),
    delete: (nome: string) => navegador.cookies.delete(nome),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Error(`redirect:${destino}`);
  },
}));

const formulario = (campos: Record<string, string>) => {
  const dados = new FormData();
  for (const [nome, valor] of Object.entries(campos)) dados.set(nome, valor);
  return dados;
};
const LOGIN = formulario({ email: " Ana@Exemplo.com ", senha: "12345678" });
const responderLogin = (corpo: object, status = 200) =>
  server.use(http.post(`${API_URL}/autenticacao/login`, () => HttpResponse.json(corpo, { status })));

beforeEach(() => navegador.cookies.clear());

describe("entrar e cadastrar", () => {
  it("guarda o token em cookie httpOnly de 7 dias e leva a /anotacoes", async () => {
    responderLogin({ token: "token-da-api" });

    await expect(entrar({}, LOGIN)).rejects.toThrow("redirect:/anotacoes");

    expect(navegador.cookies.get("sessao")).toEqual({
      value: "token-da-api",
      opcoes: { httpOnly: true, sameSite: "lax", secure: false, path: "/", maxAge: 604_800 },
    });
  });

  it("não chama a api quando os campos são inválidos e nunca devolve a senha", async () => {
    const estado = await cadastrar({}, formulario({ nome: "", email: "ana@", senha: "1234567" }));

    expect(estado).toEqual({
      valores: { nome: "", email: "ana@" },
      erros: {
        nome: "Informe seu nome",
        email: "Informe um e-mail válido",
        senha: "A senha precisa ter 8 caracteres ou mais",
      },
    });
  });

  it("mostra no campo o erro que a api apontou", async () => {
    server.use(
      http.post(`${API_URL}/autenticacao/cadastro`, () =>
        HttpResponse.json(
          { statusCode: 409, code: "EMAIL_JA_CADASTRADO", message: "x", details: [{ path: "email", message: "Já existe" }] },
          { status: 409 },
        ),
      ),
    );
    const estado = await cadastrar({}, formulario({ nome: "Ana", email: "ana@exemplo.com", senha: "12345678" }));
    expect(estado.erros).toEqual({ email: "Já existe" });
  });

  it.each([
    [401, "CREDENCIAIS_INVALIDAS", "E-mail ou senha inválidos", "E-mail ou senha inválidos"],
    [429, "TOO_MANY_REQUESTS", "Muitas tentativas.", "Muitas tentativas."],
    [500, "INTERNAL_ERROR", "Erro interno", "Não foi possível concluir agora. Tente de novo em instantes."],
  ])("traduz o erro %i da api em mensagem do formulário", async (statusCode, code, message, esperada) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    responderLogin({ statusCode, code, message }, statusCode);

    await expect(entrar({}, LOGIN)).resolves.toMatchObject({ mensagem: esperada });
    expect(navegador.cookies.size).toBe(0);
  });

  it("mostra mensagem genérica quando a api está fora do ar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(http.post(`${API_URL}/autenticacao/login`, () => HttpResponse.error()));
    await expect(entrar({}, LOGIN)).resolves.toMatchObject({ mensagem: expect.stringContaining("Tente de novo") });
  });
});

describe("sessão", () => {
  const responderUsuario = (falha = 401) =>
    server.use(
      http.get(`${API_URL}/autenticacao/usuario`, ({ request }) =>
        falha === 401 && request.headers.get("authorization") === "Bearer token-valido"
          ? HttpResponse.json({ nome: "Ana" })
          : HttpResponse.json({ statusCode: falha, code: "X", message: "x" }, { status: falha }),
      ),
    );

  it("devolve a pessoa dona do token", async () => {
    responderUsuario();
    navegador.cookies.set("sessao", { value: "token-valido" });
    await expect(exigirUsuario()).resolves.toEqual({ nome: "Ana" });
  });

  it("sem cookie leva a /entrar sem chamar a api", async () => {
    await expect(exigirUsuario()).rejects.toThrow("redirect:/entrar");
  });

  it("token recusado pela api conta como sem sessão", async () => {
    responderUsuario();
    navegador.cookies.set("sessao", { value: "token-expirado" });
    await expect(obterUsuario()).resolves.toBeNull();
    await expect(exigirUsuario()).rejects.toThrow("redirect:/entrar");
  });

  it("falha da api não é confundida com falta de sessão", async () => {
    responderUsuario(503);
    navegador.cookies.set("sessao", { value: "token-valido" });
    await expect(obterUsuario()).rejects.toThrow();
  });

  it("sair apaga o cookie e leva a /entrar", async () => {
    navegador.cookies.set("sessao", { value: "token-valido" });
    await expect(sair()).rejects.toThrow("redirect:/entrar");
    expect(navegador.cookies.size).toBe(0);
  });
});
