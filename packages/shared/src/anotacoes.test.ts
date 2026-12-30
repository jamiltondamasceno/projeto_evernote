import { describe, expect, it } from "vitest";

import { consultaAnotacoesSchema } from "./anotacoes.js";

describe("consultaAnotacoesSchema", () => {
  it.each([{}, { busca: "", pagina: "" }])("usa a primeira página, sem busca, para %j", (entrada) => {
    expect(consultaAnotacoesSchema.parse(entrada)).toEqual({ busca: "", pagina: 1 });
  });

  it("converte a página e tira os espaços das pontas da busca", () => {
    expect(consultaAnotacoesSchema.parse({ busca: "  Reunião geral ", pagina: "3" })).toEqual({
      busca: "Reunião geral",
      pagina: 3,
    });
  });

  it("aceita os limites exatos", () => {
    expect(consultaAnotacoesSchema.safeParse({ busca: "a".repeat(120), pagina: "10000" }).success).toBe(true);
  });

  it.each([
    [{ pagina: "0" }, "pagina", "A primeira página é a 1"],
    [{ pagina: "-1" }, "pagina", "A primeira página é a 1"],
    [{ pagina: "10001" }, "pagina", "A página pode ser no máximo 10000"],
    [{ pagina: "1.5" }, "pagina", "A página precisa ser um número inteiro"],
    [{ pagina: "abc" }, "pagina", "A página precisa ser um número"],
    [{ pagina: ["1", "2"] }, "pagina", "A página precisa ser um número"],
    [{ busca: "a".repeat(121) }, "busca", "A busca pode ter no máximo 120 caracteres"],
    [{ busca: "a\0b" }, "busca", "A busca tem um caractere inválido"],
    [{ busca: ["a", "b"] }, "busca", "Informe a busca uma única vez, como texto"],
  ])("recusa %j com mensagem em português", (entrada, path, mensagem) => {
    const erros = consultaAnotacoesSchema.safeParse(entrada).error?.issues.map((i) => [i.path.join("."), i.message]);
    expect(erros).toEqual([[path, mensagem]]);
  });
});
