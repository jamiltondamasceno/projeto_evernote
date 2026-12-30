import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";

import { AnotacoesModule } from "./anotacoes/anotacoes.module.js";
import { AutenticacaoModule } from "./autenticacao/autenticacao.module.js";
import { AccessGuard } from "./common/auth/access.guard.js";
import { DomainExceptionFilter } from "./common/filters/domain-exception.filter.js";
import { validateEnv } from "./config/env.js";
import { HealthModule } from "./health/health.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
      errorMessage: "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    }),
    PrismaModule,
    HealthModule,
    AutenticacaoModule,
    AnotacoesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // useExisting permite que os testes e2e substituam o AccessGuard (overrideProvider).
    AccessGuard,
    { provide: APP_GUARD, useExisting: AccessGuard },
    { provide: APP_FILTER, useClass: DomainExceptionFilter },
  ],
})
export class AppModule {}
