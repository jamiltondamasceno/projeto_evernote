import { defineConfig } from "vitest/config";

// E2E: aplicação Nest completa via supertest contra o banco de teste.
export default defineConfig({
  test: {
    include: ["test/**/*.e2e-spec.ts"],
    setupFiles: ["test/support/setup-env.ts"],
    fileParallelism: false,
    env: { TZ: "UTC" },
  },
});
