import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

import { PORTA_API_SIMULADA, PORTA_WEB_API_SIMULADA } from "./tests/support/portas";

// Portas próprias: o E2E não usa nem atrapalha o `pnpm dev` (3000 e 4000).
const PORTA_WEB = 3100;
const PORTA_API = 4100;
const URL_WEB = `http://localhost:${PORTA_WEB}`;
const URL_API = `http://localhost:${PORTA_API}`;

// Imagens enviadas nos testes: pasta temporária, apagada em tests/support/apagar-imagens.ts.
// Os processos do Playwright leem este arquivo de novo e herdam a variável do primeiro.
process.env.PASTA_IMAGENS_E2E ??= mkdtempSync(path.join(tmpdir(), "projeto-evernote-e2e-"));

// Sobe a versão compilada da web e da api: `pnpm test:e2e`, na raiz, compila as duas,
// aplica as migrations e roda o seed no banco de teste antes. Nunca reaproveita um servidor já no
// ar, que poderia estar ligado ao banco de desenvolvimento.
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.e2e.ts",
  globalTeardown: "./tests/support/apagar-imagens.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: URL_WEB,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      name: "api",
      command: "node dist/main.js",
      cwd: "../api",
      url: `${URL_API}/health/ready`,
      reuseExistingServer: false,
      env: {
        NODE_ENV: "test",
        PORT: String(PORTA_API),
        DATABASE_URL:
          process.env.DATABASE_URL_TEST ?? "postgresql://app:app@localhost:5433/projeto_evernote_test",
        WEB_ORIGIN: URL_WEB,
        JWT_SECRET: "segredo-usado-somente-nos-testes-e2e",
        PASTA_IMAGENS: process.env.PASTA_IMAGENS_E2E,
      },
    },
    {
      name: "web",
      command: `pnpm exec next start --port ${PORTA_WEB}`,
      url: URL_WEB,
      reuseExistingServer: false,
      env: {
        NODE_ENV: "production",
        API_URL: URL_API,
        // Os testes fazem o papel do proxy e informam o IP do cliente (tests/support/test.ts).
        TRUSTED_PROXY_HOPS: "1",
      },
    },
    {
      // Segunda web, ligada a uma api que o próprio teste liga, desliga e atrasa.
      name: "web-api-simulada",
      command: `pnpm exec next start --port ${PORTA_WEB_API_SIMULADA}`,
      url: `http://localhost:${PORTA_WEB_API_SIMULADA}`,
      reuseExistingServer: false,
      env: { NODE_ENV: "production", API_URL: `http://localhost:${PORTA_API_SIMULADA}` },
    },
  ],
});
