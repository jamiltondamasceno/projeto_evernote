import { describe, expect, it } from "vitest";

import { cadastroSchema, loginSchema } from "./autenticacao.js";

const valido = { nome: "Ana", email: "ana@exemplo.com", senha: "12345678" };

const mensagensDe = (entrada: unknown) =>
  cadastroSchema.safeParse(entrada).error?.issues.map((i) => [i.path.join("."), i.message]);

describe("cadastroSchema", () => {
  it("normaliza nome e e-mail, mas não mexe na senha", () => {
    expect(cadastroSchema.parse({ nome: " Ana ", email: " Ana@Exemplo.COM ", senha: " Senha 123 " })).toEqual({
      nome: "Ana",
      email: "ana@exemplo.com",
      senha: " Senha 123 ",
    });
  });

  it("aceita senha com exatamente 8 caracteres", () => {
    expect(cadastroSchema.safeParse(valido).success).toBe(true);
  });

  it.each([
    [{ senha: "1234567" }, "senha", "A senha precisa ter 8 caracteres ou mais"],
    [{ senha: "a".repeat(129) }, "senha", "A senha pode ter no máximo 128 caracteres"],
    [{ email: "ana@" }, "email", "Informe um e-mail válido"],
    [{ email: null }, "email", "Informe seu e-mail"],
    [{ nome: "   " }, "nome", "Informe seu nome"],
    [{ nome: "a".repeat(101) }, "nome", "O nome pode ter no máximo 100 caracteres"],
    [{ nome: "A\0na" }, "nome", "O nome tem um caractere inválido"],
  ])("recusa %j com mensagem em português", (campo, path, mensagem) => {
    expect(mensagensDe({ ...valido, ...campo })).toEqual([[path, mensagem]]);
  });
});

describe("loginSchema", () => {
  it("não aplica a regra de tamanho da senha, só exige que ela exista", () => {
    expect(loginSchema.safeParse({ email: "ana@exemplo.com", senha: "123" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "ana@exemplo.com", senha: "" }).success).toBe(false);
  });
});
