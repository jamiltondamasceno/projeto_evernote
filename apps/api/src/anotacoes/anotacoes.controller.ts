import { type ConsultaAnotacoes, consultaAnotacoesSchema, type ListaAnotacoes } from "@app/shared";
import { Controller, Get, Query } from "@nestjs/common";

import type { AuthUser } from "../common/auth/auth-user.js";
import { CurrentUser } from "../common/auth/current-user.decorator.js";
import { AnotacoesService } from "./anotacoes.service.js";

@Controller("anotacoes")
export class AnotacoesController {
  constructor(private readonly anotacoes: AnotacoesService) {}

  @Get()
  listar(
    @CurrentUser() usuario: AuthUser,
    @Query({ schema: consultaAnotacoesSchema }) consulta: ConsultaAnotacoes,
  ): Promise<ListaAnotacoes> {
    return this.anotacoes.listar(usuario.id, consulta);
  }
}
