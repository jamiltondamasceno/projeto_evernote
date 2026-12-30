import type { PrismaService } from "../../src/prisma/prisma.service.js";

/** Esvazia todas as tabelas do banco de teste (exceto o histórico de migrations). */
export async function truncateAll(prisma: PrismaService): Promise<void> {
  const url = process.env.DATABASE_URL ?? "";
  if (!/test/.test(new URL(url).pathname)) {
    throw new Error("truncateAll só roda em banco cujo nome contém 'test'");
  }
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"public"."${t.tablename.replaceAll('"', '""')}"`).join(", ");
  // Unsafe só aqui: nomes vêm do catálogo do banco de teste (nunca de entrada de usuário).
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}
