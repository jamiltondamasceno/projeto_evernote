import { describe, expect, it } from "vitest";

import { redact } from "./redact.js";

describe("redact", () => {
  it.each([
    ["postgresql://app:segredo123@localhost:5432/x", "segredo123"],
    ["Authorization: Bearer abc.def-ghi", "abc.def-ghi"],
    ["falhou com eyJhbGciOi.eyJzdWIiOi.assinatura", "assinatura"],
    ['{"password":"minha senha"}', "minha senha"],
    ["data: { senhaHash: '$argon2id$v=19$abc' }", "$argon2id"],
    ["usuário ana@exemplo.com não encontrado", "ana@exemplo.com"],
  ])("esconde o valor sensível em %s", (input, secret) => {
    expect(redact(input)).not.toContain(secret);
  });

  it("mantém o texto comum", () => {
    expect(redact("Projeto não encontrado")).toBe("Projeto não encontrado");
  });

  it("corta texto enorme e termina rápido", () => {
    const started = Date.now();
    const out = redact("a".repeat(200_000));
    expect(out.length).toBeLessThan(8_100);
    expect(Date.now() - started).toBeLessThan(1_000);
  });
});
