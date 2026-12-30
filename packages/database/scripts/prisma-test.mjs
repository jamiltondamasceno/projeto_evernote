// Roda um comando do Prisma no banco de teste (DATABASE_URL_TEST), sem precisar exportar variáveis à mão.
// Uso: node scripts/prisma-test.mjs migrate deploy
import "dotenv/config";
import { spawnSync } from "node:child_process";

const url = process.env.DATABASE_URL_TEST;
if (!url || !new URL(url).pathname.includes("test")) {
  console.error("DATABASE_URL_TEST ausente ou o nome do banco não contém \"test\". Nada foi executado.");
  process.exit(1);
}
const comando = ["prisma", ...process.argv.slice(2)].join(" ");
const r = spawnSync(comando, { stdio: "inherit", shell: true, env: { ...process.env, DATABASE_URL: url } });
process.exit(r.status ?? 1);
