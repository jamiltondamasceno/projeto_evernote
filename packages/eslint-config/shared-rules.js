// Regras comuns a todo o monorepo.
export const sharedRules = {
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
  "no-console": ["warn", { allow: ["warn", "error"] }],
  eqeqeq: ["error", "always"],
  // Execução de código a partir de texto (CWE-95); ver rule seguranca-de-codigo.
  "no-eval": "error",
  "no-implied-eval": "error",
  "no-new-func": "error",
};
