// Dados de teste para desenvolvimento local: `pnpm db:seed`. Pode rodar várias vezes.
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client.js";
import { exigirBancoLocal } from "./seed/banco-local.js";
import { popular, USUARIO_DE_TESTE } from "./seed/popular.js";

const connectionString = exigirBancoLocal(process.env);
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

try {
  const total = await popular(prisma);
  process.stdout.write(`Seed pronto: ${USUARIO_DE_TESTE.email}, com ${total} anotações.\n`);
} finally {
  await prisma.$disconnect();
}
