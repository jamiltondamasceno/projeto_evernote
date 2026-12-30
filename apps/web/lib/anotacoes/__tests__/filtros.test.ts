import { describe, expect, it } from "vitest";

import { enderecoAnotacoes, lerFiltrosDoEndereco, SEM_FILTROS } from "../filtros";

const ler = (consulta: string) => lerFiltrosDoEndereco(new URLSearchParams(consulta));

describe("lerFiltrosDoEndereco", () => {
  it("lê a busca e a situação", () => {
    expect(ler("busca=+reuni%C3%A3o&situacao=ativas")).toEqual({
      filtros: { busca: "reunião", situacao: "ativas" },
      erros: {},
    });
  });

  it.each(["", "busca=&situacao=", "outro=1"])("usa o padrão para %j", (consulta) => {
    expect(ler(consulta)).toEqual({ filtros: SEM_FILTROS, erros: {} });
  });

  it.each([
    ["situacao=arquivadas&busca=a", { busca: "a", situacao: "todas" }, ["situacao"]],
    ["situacao=ativas&situacao=concluidas", SEM_FILTROS, ["situacao"]],
    ["busca=a&busca=b&situacao=ativas", { busca: "", situacao: "ativas" }, ["busca"]],
    [`busca=${"a".repeat(121)}`, SEM_FILTROS, ["busca"]],
  ])("explica o que é inválido e aproveita o resto: %s", (consulta, filtros, comErro) => {
    const lidos = ler(consulta);
    expect(lidos.filtros).toEqual(filtros);
    expect(Object.entries(lidos.erros).filter(([, erro]) => erro).map(([nome]) => nome)).toEqual(comErro);
  });
});

describe("enderecoAnotacoes", () => {
  it.each([
    [SEM_FILTROS, "/anotacoes"],
    [{ busca: "a&b c", situacao: "todas" }, "/anotacoes?busca=a%26b+c"],
    [{ busca: "", situacao: "concluidas" }, "/anotacoes?situacao=concluidas"],
    [{ busca: "pão", situacao: "ativas" }, "/anotacoes?busca=p%C3%A3o&situacao=ativas"],
  ] as const)("deixa o padrão fora do endereço: %j", (filtros, endereco) => {
    expect(enderecoAnotacoes(filtros)).toBe(endereco);
  });
});
