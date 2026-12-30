// Configuração para a api e os pacotes Node (packages/*).
// Não use `consistent-type-imports` aqui: no Nest, classes injetadas precisam
// de import de valor para o metadata de injeção de dependência.
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

import { sharedRules } from "./shared-rules.js";

export default tseslint.config(
  { ignores: ["dist/**", "generated/**", "coverage/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: sharedRules,
  },
);
