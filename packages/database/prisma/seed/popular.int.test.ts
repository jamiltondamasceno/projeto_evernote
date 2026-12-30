import "dotenv/config";

import { randomUUID } from "node:crypto";

import { verify } from "@node-rs/argon2";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createPrismaClient, type PrismaClient } from "../../src/index.js";
import { ANOTACOES_DE_TESTE } from "./anotacoes.js";
import { popular, USUARIO_DE_TESTE } from "./popular.js";

describe("popular (integração)", () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = createPrismaClient(
      process.env.DATABASE_URL_TEST ?? "postgresql://app:app@localhost:5433/projeto_evernote_test",
    );
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const buscarUsuario = () =>
    prisma.usuario.findFirstOrThrow({ where: { email: USUARIO_DE_TESTE.email, deletadoEm: null } });

  it("cria o usuário de teste e as 25 anotações, e rodar de novo não duplica", async () => {
    await popular(prisma);
    await popular(prisma);

    const usuario = await buscarUsuario();
    const titulos = await prisma.anotacao.findMany({
      where: { usuarioId: usuario.id, deletadoEm: null, titulo: { in: ANOTACOES_DE_TESTE.map((a) => a.titulo) } },
      select: { titulo: true },
    });
    expect(titulos).toHaveLength(25);
    expect(await verify(usuario.senhaHash, USUARIO_DE_TESTE.senha)).toBe(true);
  });

  it("restaura as anotações do seed sem tocar em dados de outra pessoa", async () => {
    // Arrange
    const outra = await prisma.usuario.create({
      data: {
        nome: "Outra",
        email: `pessoa-${randomUUID()}@exemplo.com`,
        senhaHash: "x",
        anotacoes: { create: { titulo: "Minha" } },
      },
      include: { anotacoes: true },
    });
    await popular(prisma);
    const { id: usuarioId } = await buscarUsuario();
    const alterada = { usuarioId, titulo: ANOTACOES_DE_TESTE[0]!.titulo };
    await prisma.anotacao.updateMany({ where: alterada, data: { concluida: true, deletadoEm: new Date() } });

    // Act
    await popular(prisma);

    // Assert
    expect(await prisma.anotacao.findFirst({ where: { ...alterada, deletadoEm: null } })).toMatchObject({
      concluida: false,
    });
    expect(
      await prisma.usuario.findFirst({ where: { id: outra.id, deletadoEm: null }, include: { anotacoes: true } }),
    ).toEqual(outra);
  });
});
