import { describe, expect, it } from "vitest";

import { securityHeaders } from "../security-headers";

const valueOf = (isDev: boolean, key: string) => securityHeaders(isDev).find((h) => h.key === key)?.value;

describe("securityHeaders", () => {
  it("bloqueia enquadramento e objetos", () => {
    const csp = valueOf(false, "Content-Security-Policy");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it("só libera eval em desenvolvimento", () => {
    expect(valueOf(false, "Content-Security-Policy")).not.toContain("unsafe-eval");
    expect(valueOf(true, "Content-Security-Policy")).toContain("unsafe-eval");
  });
});
