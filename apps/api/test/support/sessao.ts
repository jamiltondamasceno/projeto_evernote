import type { Usuario } from "@app/database";
import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import { AutenticacaoModule } from "../../src/autenticacao/autenticacao.module.js";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import { criarUsuario } from "./factories/index.js";

/** O JwtService configurado pela aplicação, para emitir tokens nos testes. */
export function jwtDaAplicacao(app: INestApplication): JwtService {
  return app.select(AutenticacaoModule).get(JwtService);
}

/**
 * Cria um usuário e um token válido para ele, sem passar pelo limite de tentativas.
 * Uso: `request(app.getHttpServer()).get("/rota").auth(token, { type: "bearer" })`.
 */
export async function criarSessao(
  app: INestApplication,
  dados?: Parameters<typeof criarUsuario>[1],
): Promise<{ usuario: Usuario; token: string }> {
  const usuario = await criarUsuario(app.get(PrismaService), dados);
  return { usuario, token: await jwtDaAplicacao(app).signAsync({ sub: usuario.id }) };
}
