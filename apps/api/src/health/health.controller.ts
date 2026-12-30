import { Controller, Get } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";

import { Public } from "../common/auth/public.decorator.js";
import { DatabaseUnavailableError } from "../common/errors/common-errors.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  // Vivo: o processo responde. Não consulta o banco.
  @Public()
  @SkipThrottle()
  @Get()
  check(): { status: "ok" } {
    return { status: "ok" };
  }

  // Pronto: o banco responde. Usado pelo deploy. Continua com o limite de
  // requisições, porque é público e abre consulta.
  @Public()
  @Get("ready")
  async ready(): Promise<{ status: "ok" }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new DatabaseUnavailableError();
    }
    return { status: "ok" };
  }
}
