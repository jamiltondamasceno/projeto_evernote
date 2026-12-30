import { describe, expect, it } from "vitest";

import { clientIpFrom } from "../client-ip";

const forged = new Headers({ "x-forwarded-for": "1.1.1.1, 203.0.113.7" });

describe("clientIpFrom", () => {
  it("ignora o valor forjado pelo cliente e usa o do proxy", () => {
    expect(clientIpFrom(forged, 1)).toBe("203.0.113.7");
  });

  it("não confia em nada sem proxy na frente", () => {
    expect(clientIpFrom(forged, 0)).toBeUndefined();
  });

  it("devolve undefined quando faltam saltos", () => {
    expect(clientIpFrom(new Headers(), 1)).toBeUndefined();
  });
});
