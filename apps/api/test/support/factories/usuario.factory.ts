import { randomUUID } from "node:crypto";

import type { Usuario } from "@app/database";
import { hash } from "@node-rs/argon2";

import type { PrismaService } from "../../../src/prisma/prisma.service.js";

export const SENHA_PADRAO = "senha-de-teste";

/** Cria um usuário no banco de teste, com e-mail único e a senha SENHA_PADRAO. */
export async function criarUsuario(
  prisma: PrismaService,
  dados: Partial<Pick<Usuario, "nome" | "email" | "deletadoEm">> & { senha?: string } = {},
): Promise<Usuario> {
  const { senha = SENHA_PADRAO, ...campos } = dados;
  return prisma.usuario.create({
    data: {
      nome: "Pessoa de Teste",
      email: `pessoa-${randomUUID()}@exemplo.com`,
      senhaHash: await hash(senha),
      ...campos,
    },
  });
}
