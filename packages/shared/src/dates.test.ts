import { describe, expect, it } from "vitest";

import { currentMonth, monthRange, periodQuerySchema } from "./dates.js";

describe("monthRange", () => {
  it("devolve período semiaberto do mês", () => {
    expect(monthRange("2026-10")).toEqual({ from: "2026-10-01", to: "2026-11-01" });
  });

  it("vira o ano em dezembro", () => {
    expect(monthRange("2026-12")).toEqual({ from: "2026-12-01", to: "2027-01-01" });
  });
});

describe("currentMonth", () => {
  it("devolve o mês no fuso da aplicação", () => {
    // Meio do mês: vale para qualquer fuso configurado.
    expect(currentMonth(new Date("2026-10-15T12:00:00Z"))).toBe("2026-10");
  });
});

describe("periodQuerySchema", () => {
  it("recusa from posterior a to", () => {
    expect(periodQuerySchema.safeParse({ from: "2026-11-01", to: "2026-10-01" }).success).toBe(false);
  });

  it("recusa período maior que 366 dias", () => {
    expect(periodQuerySchema.safeParse({ from: "2025-01-01", to: "2026-10-01" }).success).toBe(false);
  });

  it("aceita um mês", () => {
    expect(periodQuerySchema.safeParse(monthRange("2026-10")).success).toBe(true);
  });
});
