type Problema = { path: string | PropertyKey[]; message: string };

/** Erros do Zod ou da api → { campo: mensagem }. Fica só a primeira mensagem de cada campo. */
export function errosPorCampo(problemas: Problema[]): Record<string, string> {
  const pares = problemas.map(({ path, message }) => [Array.isArray(path) ? path.join(".") : path, message] as const);
  return Object.fromEntries(pares.toReversed());
}
