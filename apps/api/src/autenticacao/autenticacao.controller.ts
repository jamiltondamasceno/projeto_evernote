import {
  type Cadastro,
  cadastroSchema,
  type Login,
  loginSchema,
  type TokenSessao,
  type UsuarioLogado,
} from "@app/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { minutes, Throttle } from "@nestjs/throttler";

import type { AuthUser } from "../common/auth/auth-user.js";
import { CurrentUser } from "../common/auth/current-user.decorator.js";
import { Public } from "../common/auth/public.decorator.js";
import { LIMITE_PAINEL } from "../common/limites.js";
import { AutenticacaoService } from "./autenticacao.service.js";

/** Tentativas por IP, contadas em separado para cadastro e login. */
export const LIMITE_TENTATIVAS = { limit: 10, ttl: minutes(5) };

@Controller("autenticacao")
export class AutenticacaoController {
  constructor(private readonly autenticacao: AutenticacaoService) {}

  @Public()
  @Throttle({ default: LIMITE_TENTATIVAS })
  @Post("cadastro")
  cadastrar(@Body({ schema: cadastroSchema }) dados: Cadastro): Promise<TokenSessao> {
    return this.autenticacao.cadastrar(dados);
  }

  @Public()
  @Throttle({ default: LIMITE_TENTATIVAS })
  @HttpCode(HttpStatus.OK)
  @Post("login")
  entrar(@Body({ schema: loginSchema }) dados: Login): Promise<TokenSessao> {
    return this.autenticacao.entrar(dados);
  }

  @Throttle({ default: LIMITE_PAINEL })
  @Get("usuario")
  buscarUsuarioLogado(@CurrentUser() usuario: AuthUser): Promise<UsuarioLogado> {
    return this.autenticacao.buscarUsuarioLogado(usuario.id);
  }
}
