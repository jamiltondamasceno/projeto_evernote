import { describe, expect, it } from "vitest";

import { formatarData } from "../formatar-data";

describe("formatarData", () => {
  it("usa o fuso da aplicação, e não o do servidor", () => {
    expect(formatarData("2026-12-28T17:30:00.000Z")).toBe("28/12/2026");
    // 1h da manhã em UTC ainda é o dia anterior em São Paulo.
    expect(formatarData("2027-01-01T01:00:00.000Z")).toBe("31/12/2026");
  });
});
