import type { Destaque } from "@app/shared";
import { describe, expect, it } from "vitest";

import { caracteresEspeciais, localizarTermo, resumir } from "./texto.js";

// Como o banco normaliza estes caracteres; anotacoes.e2e-spec.ts confere com o banco de verdade.
const NORMALIZADOS = new Map([
  ["ã", "a"],
  ["Ã", "a"],
  ["ç", "c"],
  ["a\u0303", "a"],
  ["ß", "ss"],
  ["æ", "ae"],
  ["…", "..."],
  ["\u0301", ""],
]);
const localizar = (termo: string) => (texto: string) => localizarTermo(texto, termo, NORMALIZADOS);
/** O texto com os destaques entre colchetes. */
const marcar = (texto: string, destaques: Destaque[]) =>
  destaques.reduceRight((t, { inicio, fim }) => `${t.slice(0, inicio)}[${t.slice(inicio, fim)}]${t.slice(fim)}`, texto);

describe("caracteresEspeciais", () => {
  it("devolve cada caractere fora do ASCII uma vez, com os acentos separados junto da letra", () => {
    expect([...caracteresEspeciais(["ação a\u0303", "não 👩🏽‍💻!"])]).toEqual(["ç", "ã", "a\u0303", "👩🏽‍💻"]);
  });
});

describe("localizarTermo", () => {
  it.each([
    ["sem termo", "Reunião", "", "Reunião"],
    ["que não aparece", "Reunião", "xyz", "Reunião"],
    ["com maiúsculas e acento", "A REUNIÃO e a reunião", "reuniao", "A [REUNIÃO] e a [reunião]"],
    ["com acento separado da letra", "Na\u0303o e na\u0303o", "nao", "[Na\u0303o] e [na\u0303o]"],
    ["depois de um acento solto, que some", "\u0301abc", "abc", "\u0301[abc]"],
    ["dentro de ß, que vira duas letras", "Straße 9", "strasse", "[Straße] 9"],
    ["que pega só parte de ß", "Straße", "s", "[S]tra[ß]e"],
    ["depois de æ", "æon ok", "ok", "æon [ok]"],
    ["depois de emoji", "🎉👩🏽‍💻 festa", "festa", "🎉👩🏽‍💻 [festa]"],
    ["que é parte de um emoji composto", "👩🏽‍💻!", "👩", "[👩🏽‍💻]!"],
    ["vizinho dele mesmo", "banana nana", "na", "ba[nana] [nana]"],
    ["com caracteres especiais de regex", "a.b (a.b) axb", "a.b", "[a.b] ([a.b]) axb"],
  ])("marca o termo %s", (_caso, texto, termo, esperado) => {
    expect(marcar(texto, localizar(termo)(texto))).toBe(esperado);
  });
});

describe("resumir", () => {
  const marcado = (descricao: string, termo = "") => {
    const { texto, destaques } = resumir(descricao, localizar(termo));
    return marcar(texto, destaques);
  };

  it("mantém a descrição curta como está", () => {
    expect(marcado("Leite\nPão")).toBe("Leite\nPão");
  });

  it("corta em 300 caracteres sem partir um emoji", () => {
    expect(marcado("a".repeat(301))).toBe("a".repeat(300));
    expect(marcado(`a${"😀".repeat(400)}`)).toBe(`a${"😀".repeat(299)}`);
  });

  it("começa do início quando a busca não está na descrição ou aparece logo", () => {
    expect(marcado("Leite e pão", "xyz")).toBe("Leite e pão");
    expect(marcado("Comprar leite e pão", "leite")).toBe("Comprar [leite] e pão");
  });

  it("mostra o trecho em volta da busca que está longe do começo, sem cortar palavras", () => {
    const descricao = `${"palavra ".repeat(500)}antes da reunião com todos ${"fim ".repeat(200)}`;
    const resumo = marcado(descricao, "reuniao");
    expect(resumo).toMatch(/^…palavra antes da \[reunião\] com todos fim/);
    expect(resumo.length).toBeLessThanOrEqual(303);
  });

  it("não parte um caractere quando a busca está dentro de uma palavra longa", () => {
    expect(marcado(`${"😀".repeat(50)}x${"y".repeat(400)}`, "xy")).toMatch(/^…(😀){10}\[xy\]y/u);
    expect(marcado(`${"😀".repeat(50)}xx`, "x")).toMatch(/^…(😀){10}\[xx\]$/u);
    expect(marcado(`z${"😀".repeat(50)}axx`, "xx")).toMatch(/^…(😀){9}a\[xx\]$/u);
  });

  it("não marca as reticências que acrescenta", () => {
    expect(marcado(`${"a".repeat(50)} fim. Ponto`, ".")).toBe("…fim[.] Ponto");
  });
});
