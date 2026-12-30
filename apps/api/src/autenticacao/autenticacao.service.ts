import { randomUUID } from "node:crypto";

import { Prisma } from "@app/database";
import type { Cadastro, Login, TokenSessao, UsuarioLogado } from "@app/shared";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";

import type { AuthUser } from "../common/auth/auth-user.js";
import { UnauthenticatedError } from "../common/errors/common-errors.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CredenciaisInvalidasError, EmailJaCadastradoError } from "./autenticacao.errors.js";

const payloadSchema = z.object({ sub: z.uuid() });

@Injectable()
export class AutenticacaoService {
  // Comparado quando o e-mail não existe, para o login levar o mesmo tempo nos dois casos.
  private readonly hashFicticio = hash(randomUUID());

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async cadastrar({ nome, email, senha }: Cadastro): Promise<TokenSessao> {
    const senhaHash = await hash(senha);
    try {
      const usuario = await this.prisma.usuario.create({ data: { nome, email, senhaHash }, select: { id: true } });
      return await this.emitirToken(usuario.id);
    } catch (error) {
      // O índice único decide, e não uma consulta antes: vale também para cadastros simultâneos.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new EmailJaCadastradoError();
      }
      throw error;
    }
  }

  async entrar({ email, senha }: Login): Promise<TokenSessao> {
    const usuario = await this.prisma.usuario.findFirst({
      where: { email, deletadoEm: null },
      select: { id: true, senhaHash: true },
    });
    const isSenhaCorreta = await verify(usuario?.senhaHash ?? (await this.hashFicticio), senha);
    if (!usuario || !isSenhaCorreta) throw new CredenciaisInvalidasError();
    return this.emitirToken(usuario.id);
  }

  /** Valida o token e confirma que a conta ainda existe. Qualquer falha vira 401. */
  async validarToken(token: string): Promise<AuthUser> {
    const payload: unknown = await this.jwt.verifyAsync(token).catch(() => undefined);
    const resultado = payloadSchema.safeParse(payload);
    if (!resultado.success) throw new UnauthenticatedError();

    const usuario = await this.prisma.usuario.findFirst({
      where: { id: resultado.data.sub, deletadoEm: null },
      select: { id: true },
    });
    if (!usuario) throw new UnauthenticatedError();
    return usuario;
  }

  async buscarUsuarioLogado(id: string): Promise<UsuarioLogado> {
    const usuario = await this.prisma.usuario.findFirst({ where: { id, deletadoEm: null }, select: { nome: true } });
    if (!usuario) throw new UnauthenticatedError();
    return usuario;
  }

  private async emitirToken(usuarioId: string): Promise<TokenSessao> {
    return { token: await this.jwt.signAsync({ sub: usuarioId }) };
  }
}
