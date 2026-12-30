// Aplica as migrations no banco de teste (DATABASE_URL_TEST), sem precisar exportar variáveis à mão.
import "dotenv/config";
import { spawnSync } from "node:child_process";

const url = process.env.DATABASE_URL_TEST;
if (!url || !new URL(url).pathname.includes("test")) {
  console.error("DATABASE_URL_TEST ausente ou o nome do banco não contém \"test\". Nada foi aplicado.");
  process.exit(1);
}
const r = spawnSync("prisma", ["migrate", "deploy"], { stdio: "inherit", shell: true, env: { ...process.env, DATABASE_URL: url } });
process.exit(r.status ?? 1);
