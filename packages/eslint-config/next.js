// Configuração para o apps/web.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

import { sharedRules } from "./shared-rules.js";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      ...sharedRules,
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
]);
