// Seed idempotente para desenvolvimento local. Use upsert para poder rodar
// várias vezes. Nunca rode em produção.
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client.js";

if (process.env.NODE_ENV === "production") throw new Error("O seed não roda em produção");

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL não definida");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main(): Promise<void> {
  // Nenhum dado inicial por enquanto.
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
