import { describe, expect, it } from "vitest";

import { alteracaoAnotacaoSchema, consultaAnotacoesSchema, dadosAnotacaoSchema } from "./anotacoes.js";

describe("consultaAnotacoesSchema", () => {
  it.each([{}, { busca: "", situacao: "", pagina: "" }])("usa a primeira página, sem busca nem filtro, para %j", (entrada) => {
    expect(consultaAnotacoesSchema.parse(entrada)).toEqual({ busca: "", situacao: "todas", pagina: 1 });
  });

  it("converte a página e tira os espaços das pontas da busca", () => {
    expect(consultaAnotacoesSchema.parse({ busca: "  Reunião geral ", pagina: "3" })).toEqual({
      busca: "Reunião geral",
      situacao: "todas",
      pagina: 3,
    });
  });

  it.each(["todas", "ativas", "concluidas"])("aceita a situação %s", (situacao) => {
    expect(consultaAnotacoesSchema.parse({ situacao }).situacao).toBe(situacao);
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
    [{ situacao: "arquivadas" }, "situacao", "A situação precisa ser todas, ativas ou concluidas"],
    [{ situacao: "Ativas" }, "situacao", "A situação precisa ser todas, ativas ou concluidas"],
    [{ situacao: ["ativas", "todas"] }, "situacao", "A situação precisa ser todas, ativas ou concluidas"],
    [{ busca: ["a", "b"] }, "busca", "Informe a busca uma única vez, como texto"],
  ])("recusa %j com mensagem em português", (entrada, path, mensagem) => {
    const erros = consultaAnotacoesSchema.safeParse(entrada).error?.issues.map((i) => [i.path.join("."), i.message]);
    expect(erros).toEqual([[path, mensagem]]);
  });
});

describe("dadosAnotacaoSchema", () => {
  it("só o título é obrigatório", () => {
    expect(dadosAnotacaoSchema.parse({ titulo: "  Compras " })).toEqual({
      titulo: "Compras",
      descricao: "",
      concluida: false,
    });
  });

  it("converte a caixa marcada e mantém os espaços da descrição", () => {
    expect(dadosAnotacaoSchema.parse({ titulo: "a", descricao: "  - item\n", concluida: "true" })).toEqual({
      titulo: "a",
      descricao: "  - item\n",
      concluida: true,
    });
  });

  it("conta cada quebra de linha como um caractere, mesmo enviada como CRLF", () => {
    const { descricao } = dadosAnotacaoSchema.parse({ titulo: "a", descricao: "\r\n".repeat(10_000) });
    expect(descricao).toBe("\n".repeat(10_000));
    expect(dadosAnotacaoSchema.safeParse({ titulo: "a", descricao: "\r\n".repeat(10_001) }).success).toBe(false);
  });

  it("aceita os limites exatos", () => {
    const entrada = { titulo: "a".repeat(120), descricao: "a".repeat(10_000) };
    expect(dadosAnotacaoSchema.safeParse(entrada).success).toBe(true);
  });

  it.each([
    [{ titulo: undefined }, "titulo", "Informe o título"],
    [{ titulo: " \r\n " }, "titulo", "Informe o título"],
    [{ titulo: "a".repeat(121) }, "titulo", "O título pode ter no máximo 120 caracteres"],
    [{ titulo: "a\0b" }, "titulo", "O título tem um caractere inválido"],
    [{ descricao: "a".repeat(10_001) }, "descricao", "A descrição pode ter no máximo 10.000 caracteres"],
    [{ descricao: "a\0b" }, "descricao", "A descrição tem um caractere inválido"],
    [{ descricao: ["a", "b"] }, "descricao", "Informe a descrição uma única vez, como texto"],
    [{ concluida: "sim" }, "concluida", "Informe true ou false"],
  ])("recusa %j com mensagem em português", (campo, path, mensagem) => {
    const erros = dadosAnotacaoSchema
      .safeParse({ titulo: "Compras", ...campo })
      .error?.issues.map((i) => [i.path.join("."), i.message]);
    expect(erros).toEqual([[path, mensagem]]);
  });
});

describe("alteracaoAnotacaoSchema", () => {
  it("não preenche o que não veio", () => {
    expect(alteracaoAnotacaoSchema.parse({})).toEqual({});
    expect(alteracaoAnotacaoSchema.parse({ titulo: " a " })).toEqual({ titulo: "a" });
  });

  it.each([
    [true, true],
    ["true", true],
    [false, false],
    ["false", false],
  ])("aceita %j em JSON ou em formulário", (valor, esperado) => {
    expect(alteracaoAnotacaoSchema.parse({ concluida: valor, removerImagem: valor })).toEqual({
      concluida: esperado,
      removerImagem: esperado,
    });
  });

  it.each([
    [undefined, "", "Informe ao menos um campo para alterar"],
    [[], "", "Informe ao menos um campo para alterar"],
    [{ titulo: "a", dono: "x" }, "", "Campo desconhecido: dono"],
    [{ titulo: "" }, "titulo", "Informe o título"],
    [{ concluida: null }, "concluida", "Informe true ou false"],
    [{ removerImagem: "sim" }, "removerImagem", "Informe true ou false"],
  ])("recusa %j com mensagem em português", (entrada, path, mensagem) => {
    const erros = alteracaoAnotacaoSchema.safeParse(entrada).error?.issues.map((i) => [i.path.join("."), i.message]);
    expect(erros).toEqual([[path, mensagem]]);
  });
});
