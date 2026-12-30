import { defineConfig, devices } from "@playwright/test";

// Portas próprias: o E2E não usa nem atrapalha o `pnpm dev` (3000 e 4000).
const PORTA_WEB = 3100;
const PORTA_API = 4100;
const URL_WEB = `http://localhost:${PORTA_WEB}`;
const URL_API = `http://localhost:${PORTA_API}`;

// Sobe a versão compilada da web e da api: `pnpm test:e2e`, na raiz, compila as duas
// e aplica as migrations no banco de teste antes. Nunca reaproveita um servidor já no
// ar, que poderia estar ligado ao banco de desenvolvimento.
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.e2e.ts",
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
  ],
});
