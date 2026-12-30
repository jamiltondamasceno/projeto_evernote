import { defineConfig } from "vitest/config";

// Unitários (*.spec.ts) e integração com banco de teste (*.int-spec.ts).
export default defineConfig({
  test: {
    include: ["src/**/*.spec.ts", "src/**/*.int-spec.ts"],
    setupFiles: ["test/support/setup-env.ts"],
    fileParallelism: false,
    env: { TZ: "UTC" },
  },
});
