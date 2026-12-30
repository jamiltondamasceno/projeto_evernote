import { defineConfig } from "vitest/config";

// Unitários e integração do seed, no banco de teste.
export default defineConfig({
  test: {
    include: ["prisma/**/*.test.ts"],
    fileParallelism: false,
    env: { TZ: "UTC" },
  },
});
