import { TAMANHO_MAXIMO_RESUMO } from "@app/shared";

/** O Prisma repassa `%` e `_` ao LIKE como curingas; com a barra, valem como texto comum. */
export function escaparCuringas(texto: string): string {
  return texto.replace(/[\\%_]/g, "\\$&");
}

/** Começo da descrição, sem partir ao meio um emoji ou outro caractere de dois códigos. */
export function resumir(descricao: string): string {
  const inicio = descricao.slice(0, TAMANHO_MAXIMO_RESUMO * 2);
  return Array.from(inicio).slice(0, TAMANHO_MAXIMO_RESUMO).join("");
}
