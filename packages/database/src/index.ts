// Único ponto de acesso ao client gerado. Só apps/api importa este pacote.
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client.js";

export * from "../generated/prisma/client.js";
export { PrismaPg };

export function createPrismaClient(connectionString: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
