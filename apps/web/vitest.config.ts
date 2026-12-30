import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      "server-only": fileURLToPath(new URL("./mocks/server-only.ts", import.meta.url)),
    },
  },
  test: {
    // Padrão node; componentes declaram `// @vitest-environment jsdom` no topo.
    environment: "node",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "tests/**"],
    setupFiles: ["./mocks/setup.ts"],
    env: { TZ: "UTC" },
  },
});
