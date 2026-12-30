import { describe, expect, it } from "vitest";

import { exigirBancoLocal } from "./banco-local.js";

const LOCAL = "postgresql://app:segredo@localhost:5433/projeto";

describe("exigirBancoLocal", () => {
  it.each([LOCAL, "postgresql://app:segredo@127.0.0.1/projeto", "postgresql://app:segredo@[::1]:5432/projeto"])(
    "aceita banco local em desenvolvimento: %s",
    (url) => {
      expect(exigirBancoLocal({ NODE_ENV: "development", DATABASE_URL: url })).toBe(url);
    },
  );

  it("recusa produção, mesmo com banco local", () => {
    expect(() => exigirBancoLocal({ NODE_ENV: "production", DATABASE_URL: LOCAL })).toThrow("não roda em produção");
  });

  it.each([
    "postgresql://app:segredo@banco.exemplo.com/projeto",
    "postgresql://app:segredo@localhost.exemplo.com/projeto",
    "postgresql://app:segredo@localhost/projeto?host=banco.exemplo.com",
  ])("recusa banco que não é local, sem mostrar a senha: %s", (url) => {
    expect(() => exigirBancoLocal({ DATABASE_URL: url })).toThrow(/^O seed só roda em banco local$/);
  });

  it.each([undefined, "", "localhost"])("recusa DATABASE_URL ausente ou inválida: %j", (url) => {
    expect(() => exigirBancoLocal({ DATABASE_URL: url })).toThrow(/DATABASE_URL/);
  });
});
