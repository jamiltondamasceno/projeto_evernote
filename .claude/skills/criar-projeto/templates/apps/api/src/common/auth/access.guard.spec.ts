import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";

import { UnauthenticatedError } from "../errors/common-errors.js";
import { AccessGuard } from "./access.guard.js";
import { Public } from "./public.decorator.js";

class Example {
  @Public()
  open(): void {}

  closed(): void {}
}

function contextFor(handler: () => void): ExecutionContext {
  return { getHandler: () => handler, getClass: () => Example } as unknown as ExecutionContext;
}

describe("AccessGuard", () => {
  const guard = new AccessGuard(new Reflector());

  it("libera rota @Public()", () => {
    expect(guard.canActivate(contextFor(Example.prototype.open))).toBe(true);
  });

  it("nega rota sem @Public() (fail-closed)", () => {
    expect(() => guard.canActivate(contextFor(Example.prototype.closed))).toThrow(UnauthenticatedError);
  });
});
