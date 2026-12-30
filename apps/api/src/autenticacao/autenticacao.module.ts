import { VALIDADE_TOKEN_SEGUNDOS } from "@app/shared";
import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";

import type { Env } from "../config/env.js";
import { AutenticacaoController } from "./autenticacao.controller.js";
import { AutenticacaoService } from "./autenticacao.service.js";

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get("JWT_SECRET", { infer: true }),
        signOptions: { algorithm: "HS256", expiresIn: VALIDADE_TOKEN_SEGUNDOS },
        verifyOptions: { algorithms: ["HS256"] },
      }),
    }),
  ],
  controllers: [AutenticacaoController],
  providers: [AutenticacaoService],
  exports: [AutenticacaoService],
})
export class AutenticacaoModule {}
