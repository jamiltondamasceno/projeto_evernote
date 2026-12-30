import { describe, expect, it } from "vitest";

import { amountCentsSchema, formatCents, parseBRLToCents } from "./money.js";

describe("parseBRLToCents", () => {
  it.each([
    ["19,99", 1999],
    ["19.99", 1999],
    ["1.234,56", 123456],
    ["R$ 10", 1000],
    ["0,1", 10],
    ["0,01", 1],
  ])("converte %s em %i centavos", (input, expected) => {
    expect(parseBRLToCents(input)).toBe(expected);
  });

  it.each(["abc", "", "1,234", "10,"])("recusa %s", (input) => {
    expect(parseBRLToCents(input)).toBeNull();
  });
});

describe("formatCents", () => {
  it("formata em reais", () => {
    expect(formatCents(1999)).toBe("R$ 19,99");
  });

  it("recusa valores não inteiros", () => {
    expect(() => formatCents(19.99)).toThrow(TypeError);
  });
});

describe("amountCentsSchema", () => {
  it.each([0, -1, 1.5])("recusa %s", (value) => {
    expect(amountCentsSchema.safeParse(value).success).toBe(false);
  });

  it("aceita inteiro positivo", () => {
    expect(amountCentsSchema.parse(1999)).toBe(1999);
  });
});
