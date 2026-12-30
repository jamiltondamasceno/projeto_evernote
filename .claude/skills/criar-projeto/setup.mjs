#!/usr/bin/env node
/**
 * setup.mjs — skill criar-projeto
 *
 * Gera um monorepo (Turborepo + pnpm, apps/web Next.js,
 * apps/api NestJS, packages database/shared/eslint-config/typescript-config
 * e Postgres em Docker) com toda a estrutura transversal e
 * NENHUMA funcionalidade de negócio. As features entram depois, a partir de docs/specs/.
 *
 * Uso (na pasta do projeto):  node <pasta-da-skill>/setup.mjs [opções]
 *   --name <nome>          nome do projeto (padrão: nome da pasta)
 *   --titulo <texto>       nome exibido na tela (padrão: derivado do nome)
 *   --descricao <texto>    uma ou duas frases sobre o produto
 *   --fuso <IANA>          fuso de "hoje" e "mês atual" (padrão: America/Sao_Paulo)
 *   --porta-db <n>         porta local do Postgres (padrão: 5432)
 *   --dinheiro             inclui o módulo de valores monetários (centavos, BRL)
 *
 * - Idempotente: aborta se já existir turbo.json, apps/ ou packages/.
 * - Seguro: nunca sobrescreve arquivo existente (lista os pulados no final) e
 *   não toca em .git/.
 * - Multiplataforma: só APIs do Node; comandos externos: pnpm, docker (opcional).
 */

import { execSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Versões fixadas em 2026-10-15; next e zod revistos em 2026-12-11 e vite em 2026-12-16 (falhas de segurança) (todas publicadas há 7 dias ou mais, para
// respeitar o minimumReleaseAge do pnpm). Revise a cada 3 meses consultando a
// documentação (context7) e o changelog de cada pacote; mantenha os pares
// indicados na mesma versão.
const VERSIONS = {
  NODE_MAJOR: "24",
  PNPM: "12.11.2",
  TURBO: "2.11.7",
  TYPESCRIPT: "6.0.3", // @nestjs/cli 12 e typescript-eslint 8.71 exigem TS < 6.1
  TYPES_NODE: "24.19.1",
  ESLINT: "9.39.5", // eslint-config-next 16 ainda usa plugins da linha 9
  ESLINT_JS: "9.39.5",
  TS_ESLINT: "8.71.1",
  GLOBALS: "17.12.0",
  ZOD: "4.6.6",
  VITEST: "5.0.3",
  VITE: "8.4.2", // 8.3.0–8.3.6 têm falha crítica (GHSA-p4f5-76q4-ffq7)
  PRISMA: "7.10.0", // prisma, @prisma/client e @prisma/adapter-pg juntos
  DOTENV: "18.0.6",
  TSX: "4.23.15",
  NEST: "12.1.2", // @nestjs/common, core, platform-express, testing juntos
  NEST_CLI: "12.0.8",
  NEST_SCHEMATICS: "12.0.6",
  NEST_CONFIG: "12.0.1",
  NEST_THROTTLER: "6.7.1",
  HELMET: "8.3.0",
  REFLECT_METADATA: "0.2.2",
  RXJS: "7.8.2",
  TYPES_EXPRESS: "5.0.6",
  SUPERTEST: "7.3.1",
  TYPES_SUPERTEST: "7.2.1",
  NEXT: "16.4.6", // next e eslint-config-next juntos
  REACT: "19.3.0", // react, react-dom, @types/react e @types/react-dom
  TYPES_REACT: "19.3.0",
  TAILWIND: "4.3.3", // tailwindcss e @tailwindcss/turbopack juntos
  SHADCN: "4.21.4",
  BASE_UI: "1.8.0",
  CVA: "0.7.1",
  CN: "0.4.0",
  LUCIDE: "1.54.0",
  TW_ANIMATE: "1.4.0",
  SERVER_ONLY: "0.0.1",
  VITE_REACT: "6.1.1",
  JSDOM: "30.1.1",
  MSW: "2.15.0",
  PLAYWRIGHT: "1.64.0",
  TL_DOM: "10.4.2",
  TL_REACT: "16.3.3",
  TL_JEST_DOM: "7.0.1",
  TL_USER_EVENT: "14.6.7",
};

const ROOT = process.cwd();
const SKILL_DIR = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATES = path.join(SKILL_DIR, "templates");

// Nomes que não podem ficar com o nome real dentro de templates/.
const RENAMES = { gitignore: ".gitignore", "env.example": ".env.example", nvmrc: ".nvmrc" };

const skipped = [];
const pending = [];

// ---------- utilitários ----------
function log(message) {
  console.log(`\n▶ ${message}`);
}

function ok(message) {
  console.log(`✅ ${message}`);
}

function fail(message) {
  console.error(`\n❌ ${message}`);
  process.exit(1);
}

function run(cmd, { cwd = ROOT, env } = {}) {
  console.log(`\n$ ${cmd}${cwd === ROOT ? "" : `   (em ${path.relative(ROOT, cwd)})`}`);
  const result = spawnSync(cmd, { cwd, stdio: "inherit", shell: true, env: { ...process.env, ...env } });
  if (result.status !== 0) fail(`Falhou: ${cmd}`);
}

function tryRun(cmd) {
  console.log(`\n$ ${cmd}`);
  return spawnSync(cmd, { cwd: ROOT, stdio: "inherit", shell: true }).status === 0;
}

function has(cmd) {
  return spawnSync(cmd, { stdio: "ignore", shell: true }).status === 0;
}

/** `docker info` falha se o Docker não existe ou se o serviço está desligado. */
function hasDocker() {
  return has("docker info") && has("docker compose version");
}

/** Texto livre que entra em TSX, YAML e Markdown: uma linha, sem caracteres de marcação. */
function cleanText(value) {
  return value.replace(/[\r\n]+/g, " ").replace(/[<>{}"`\\]/g, "").trim();
}

function parseArgs() {
  const args = process.argv.slice(2);
  const options = { name: "", titulo: "", descricao: "", fuso: "America/Sao_Paulo", "porta-db": "5432", dinheiro: false };
  for (let i = 0; i < args.length; i += 1) {
    const key = args[i].replace(/^--/, "");
    if (key === "dinheiro") {
      options.dinheiro = true;
    } else if (key in options && args[i + 1] !== undefined) {
      options[key] = args[(i += 1)];
    } else {
      fail(`Opção desconhecida ou sem valor: ${args[i]}`);
    }
  }
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: options.fuso });
  } catch {
    fail(`Fuso horário inválido: ${options.fuso}`);
  }
  const dbPort = Number(options["porta-db"]);
  if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) fail(`Porta inválida: ${options["porta-db"]}`);
  const raw = options.name || path.basename(ROOT);
  const name = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const projectName = name || "app";
  const dbName = `${/^[0-9]/.test(projectName) ? "db_" : ""}${projectName.replace(/-/g, "_")}`;
  const title = cleanText(options.titulo) || projectName.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
  const description = cleanText(options.descricao) || "Aplicação web com contas de usuário.";
  return { ...options, name: projectName, dbName, dbPort, titulo: title, descricao: description };
}

function fillPlaceholders(content, values) {
  return content.replace(/__([A-Z0-9_]+)__/g, (match, key) => {
    if (!(key in values)) fail(`Placeholder sem valor: ${match}`);
    return values[key];
  });
}

/** Copia templates/<from> para <to>, preenchendo placeholders, sem sobrescrever. */
function copyTree(from, to, values) {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, RENAMES[entry.name] ?? entry.name);
    if (entry.isDirectory()) {
      copyTree(src, dest, values);
      continue;
    }
    const rel = path.relative(ROOT, dest);
    if (fs.existsSync(dest)) {
      skipped.push(rel);
      continue;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, fillPlaceholders(fs.readFileSync(src, "utf-8"), values), "utf-8");
  }
}

function canConnect(url) {
  return new Promise((resolve) => {
    let host;
    let port;
    try {
      const parsed = new URL(url);
      host = parsed.hostname;
      port = Number(parsed.port || 5432);
    } catch {
      resolve(false);
      return;
    }
    const socket = net.connect({ host, port, timeout: 2000 });
    socket.once("connect", () => {
      socket.end();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function readEnvFile(file) {
  const values = {};
  if (!fs.existsSync(file)) return values;
  for (const line of fs.readFileSync(file, "utf-8").split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match) values[match[1]] = match[2];
  }
  return values;
}

// ---------- 0. pré-condições ----------
async function preflight(dbPort) {
  log("Verificando pré-condições");
  for (const marker of ["turbo.json", "apps", "packages"]) {
    if (fs.existsSync(path.join(ROOT, marker))) {
      fail(`Já existe ${marker} nesta pasta. Abortando para não sobrescrever o projeto.`);
    }
  }
  if (!fs.existsSync(path.join(ROOT, ".claude", "rules"))) {
    fail("Não achei .claude/rules/ nesta pasta. Copie a pasta .claude do kit para a raiz do projeto novo antes de rodar o setup (as rules são fixas e vêm prontas).");
  }
  const major = Number(process.versions.node.split(".")[0]);
  if (major < Number(VERSIONS.NODE_MAJOR)) {
    fail(`Node ${VERSIONS.NODE_MAJOR}+ é necessário (atual: ${process.versions.node}).`);
  }
  if (!has("pnpm -v")) {
    fail("pnpm não encontrado. Rode `corepack enable pnpm` e tente de novo.");
  }
  // Antes de gerar arquivos: porta ocupada faria o compose falhar no meio do setup.
  if (hasDocker() && (await canConnect(`postgresql://localhost:${dbPort}`))) {
    fail(`A porta ${dbPort} já está em uso (outro Postgres?). Rode de novo com --porta-db <porta livre>, por exemplo --porta-db ${dbPort + 1}.`);
  }
  ok(`Node ${process.versions.node}, pnpm ${execSync("pnpm -v").toString().trim()}`);
}

// ---------- 1. arquivos ----------
function writeFiles(values, { dinheiro }) {
  log("Copiando templates (raiz, packages, apps)");
  copyTree(path.join(TEMPLATES, "root"), ROOT, values);
  copyTree(path.join(TEMPLATES, "packages"), path.join(ROOT, "packages"), values);
  copyTree(path.join(TEMPLATES, "apps"), path.join(ROOT, "apps"), values);
  if (dinheiro) {
    const modulo = path.join(TEMPLATES, "modulos", "dinheiro");
    copyTree(path.join(modulo, "packages"), path.join(ROOT, "packages"), values);
  }

  // .env locais a partir dos exemplos (nunca versionados).
  for (const dir of ["apps/api", "apps/web", "packages/database"]) {
    const example = path.join(ROOT, dir, ".env.example");
    const env = path.join(ROOT, dir, ".env");
    if (fs.existsSync(example) && !fs.existsSync(env)) fs.copyFileSync(example, env);
  }
  for (const file of ["CLAUDE.md"]) {
    const full = path.join(ROOT, file);
    const blocks = fs.existsSync(full) ? (fs.readFileSync(full, "utf-8").match(/^\[PREENCHER\]/gm) ?? []).length : 0;
    if (blocks) pending.push(`${file}: preencha os ${blocks} blocos marcados com [PREENCHER] (o resto já vem pronto).`);
  }
  ok("Arquivos gerados");
}

// ---------- 2. dependências ----------
function install() {
  log("Instalando dependências");
  run("pnpm install");
  run("pnpm db:generate");
}

// ---------- 3. banco ----------
async function database() {
  log("Banco de dados (Postgres em Docker)");
  if (hasDocker()) {
    run("docker compose up -d --wait");
  } else {
    pending.push("Docker indisponível: ligue-o e rode `docker compose up -d --wait` e `pnpm db:deploy`.");
  }
  const testUrl = readEnvFile(path.join(ROOT, "apps/api/.env")).DATABASE_URL_TEST;
  const reachable = testUrl ? await canConnect(testUrl) : false;
  if (reachable) {
    run("pnpm db:deploy");
    run("pnpm db:deploy", { env: { DATABASE_URL: testUrl } });
    ok("Banco de desenvolvimento e de teste prontos");
  } else {
    pending.push("Banco de teste inacessível: os testes *.int-spec.ts da api não foram executados.");
  }
  return reachable;
}

// ---------- 4. validação ----------
function validate(hasDatabase) {
  log("Validação final");
  run("pnpm lint");
  run("pnpm typecheck");
  if (hasDatabase) {
    run("pnpm test");
  } else {
    run("pnpm turbo run test --filter=!@app/api");
    run('pnpm --filter @app/api exec vitest run --exclude "**/*.int-spec.ts"');
  }
  run("pnpm --filter @app/api test:e2e");
  run("pnpm build");
  if (tryRun("pnpm --filter @app/web exec playwright install chromium")) {
    run("pnpm --filter @app/web test:e2e");
  } else {
    pending.push(
      "Navegador do Playwright não instalado: rode `pnpm --filter @app/web exec playwright install chromium` e depois `pnpm --filter @app/web test:e2e`.",
    );
  }
  // Versão fixada com falha conhecida aborta a criação, em vez de aparecer só na primeira entrega.
  run("pnpm security:audit");
}

// ---------- execução ----------
const options = parseArgs();
const { name } = options;
const values = {
  ...VERSIONS,
  PROJECT_NAME: name,
  PROJECT_TITLE: options.titulo,
  PROJECT_SUMMARY: options.descricao,
  DB_NAME: options.dbName,
  DB_TEST_NAME: `${options.dbName}_test`,
  DB_PORT: String(options.dbPort),
  TIME_ZONE: options.fuso,
  SHARED_MONEY_EXPORT: options.dinheiro ? 'export * from "./money.js";\n' : "",
  MONEY_STACK: options.dinheiro ? ", dinheiro" : "",
  MONEY_CONVENTION: options.dinheiro
    ? "\n- **Dinheiro em centavos inteiros** (`amountCents: Int`); nunca `float`. Use as funções de `packages/shared/src/money.ts`."
    : "",
};
await preflight(options.dbPort);
writeFiles(values, options);
install();
const hasDatabase = await database();
validate(hasDatabase);

console.log("\n────────────────────────────────────────");
ok(`Projeto "${name}" criado e validado.`);
if (skipped.length) {
  console.log("\nArquivos que já existiam e foram mantidos:");
  for (const file of skipped) console.log(`  - ${file}`);
}
if (pending.length) {
  console.log("\n⚠️  Pendências:");
  for (const item of pending) console.log(`  - ${item}`);
}
console.log(`
Próximos passos:
  1. git init (se ainda não for repositório) e faça o primeiro commit na branch principal (main); depois crie a branch dev a partir dela, se ainda não existir.
  2. pnpm dev  →  api em http://localhost:4000/health e web em http://localhost:3000
  3. Escreva as specs em docs/specs/ (NN-<recurso>.md) e implemente uma por vez.
`);
