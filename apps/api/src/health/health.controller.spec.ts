import { describe, expect, it, vi } from "vitest";

import { DatabaseUnavailableError } from "../common/errors/common-errors.js";
import type { PrismaService } from "../prisma/prisma.service.js";
import { HealthController } from "./health.controller.js";

function controllerWith(query: () => Promise<unknown>): HealthController {
  return new HealthController({ $queryRaw: vi.fn(query) } as unknown as PrismaService);
}

describe("HealthController.ready", () => {
  it("responde ok quando o banco responde", async () => {
    await expect(controllerWith(async () => [1]).ready()).resolves.toEqual({ status: "ok" });
  });

  it("responde indisponível quando o banco falha", async () => {
    const controller = controllerWith(async () => {
      throw new Error("connect ECONNREFUSED");
    });
    await expect(controller.ready()).rejects.toBeInstanceOf(DatabaseUnavailableError);
  });
});
