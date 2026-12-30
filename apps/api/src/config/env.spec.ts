import { describe, expect, it } from "vitest";

import { validateEnv } from "./env.js";

const valid = {
  DATABASE_URL: "postgresql://app:app@localhost:5432/projeto_evernote",
  WEB_ORIGIN: "http://localhost:3000",
};

describe("validateEnv", () => {
  it("aplica padrões", () => {
    expect(validateEnv(valid)).toMatchObject({ PORT: 4000, NODE_ENV: "development" });
  });

  it("falha citando o nome da variável sem expor valores", () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: "segredo" })).toThrow(
      /^Variáveis de ambiente inválidas: DATABASE_URL$/,
    );
  });
});
