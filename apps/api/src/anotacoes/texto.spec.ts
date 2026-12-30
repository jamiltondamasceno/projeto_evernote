import { describe, expect, it } from "vitest";

import { escaparCuringas, resumir } from "./texto.js";

describe("escaparCuringas", () => {
  it("escapa só os caracteres especiais do LIKE", () => {
    expect(escaparCuringas(String.raw`100% a_b c\d`)).toBe(String.raw`100\% a\_b c\\d`);
  });
});

describe("resumir", () => {
  it("mantém a descrição curta como está", () => {
    expect(resumir("Leite\nPão")).toBe("Leite\nPão");
  });

  it("corta em 300 caracteres sem partir um emoji", () => {
    expect(resumir("a".repeat(301))).toBe("a".repeat(300));
    expect(resumir(`a${"😀".repeat(400)}`)).toBe(`a${"😀".repeat(299)}`);
  });
});
