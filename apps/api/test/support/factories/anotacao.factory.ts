import type { Anotacao, Prisma } from "@app/database";

import type { PrismaService } from "../../../src/prisma/prisma.service.js";

/** Cria uma anotação da pessoa no banco de teste. */
export async function criarAnotacao(
  prisma: PrismaService,
  usuarioId: string,
  dados: Partial<Omit<Prisma.AnotacaoUncheckedCreateInput, "usuarioId">> = {},
): Promise<Anotacao> {
  return prisma.anotacao.create({ data: { titulo: "Anotação de teste", ...dados, usuarioId } });
}
