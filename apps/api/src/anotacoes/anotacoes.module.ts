import { Module } from "@nestjs/common";

import { AnotacoesController } from "./anotacoes.controller.js";
import { AnotacoesService } from "./anotacoes.service.js";
import { ImagensService } from "./imagens.service.js";

@Module({
  controllers: [AnotacoesController],
  providers: [AnotacoesService, ImagensService],
})
export class AnotacoesModule {}
