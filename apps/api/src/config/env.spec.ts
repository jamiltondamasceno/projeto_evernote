import { describe, expect, it } from "vitest";

import { validateEnv } from "./env.js";

const valid = {
  DATABASE_URL: "postgresql://app:app@localhost:5432/projeto_evernote",
  WEB_ORIGIN: "http://localhost:3000",
  JWT_SECRET: "segredo-usado-somente-nos-testes",
};

describe("validateEnv", () => {
  it("aplica padrões", () => {
    expect(validateEnv(valid)).toMatchObject({
      PORT: 4000,
      NODE_ENV: "development",
      PASTA_IMAGENS: "uploads",
    });
  });

  it("falha citando o nome da variável sem expor valores", () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: "segredo" })).toThrow(
      /^Variáveis de ambiente inválidas: DATABASE_URL$/,
    );
  });

  it.each([undefined, "", "segredo-curto"])("recusa JWT_SECRET ausente ou fraco: %s", (JWT_SECRET) => {
    expect(() => validateEnv({ ...valid, JWT_SECRET })).toThrow(/^Variáveis de ambiente inválidas: JWT_SECRET$/);
  });

  it("recusa PASTA_IMAGENS vazia, que gravaria na pasta da própria api", () => {
    expect(() => validateEnv({ ...valid, PASTA_IMAGENS: " " })).toThrow(
      /^Variáveis de ambiente inválidas: PASTA_IMAGENS$/,
    );
  });
});
