import { Module } from "@nestjs/common";

import { AnotacoesController } from "./anotacoes.controller.js";
import { AnotacoesService } from "./anotacoes.service.js";

@Module({
  controllers: [AnotacoesController],
  providers: [AnotacoesService],
})
export class AnotacoesModule {}
