import { z } from "zod";

/** Valor monetário em centavos inteiros (nunca float). Sempre positivo. */
export const amountCentsSchema = z
  .number()
  .int("Informe um valor em centavos inteiros")
  .positive("O valor deve ser maior que zero")
  .max(Number.MAX_SAFE_INTEGER);

export type AmountCents = z.infer<typeof amountCentsSchema>;

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** 1999 → "R$ 19,99". Aceita negativos (saldo). */
export function formatCents(cents: number): string {
  if (!Number.isInteger(cents)) {
    throw new TypeError("formatCents espera centavos inteiros");
  }
  return brlFormatter.format(cents / 100);
}

/**
 * Converte o texto digitado pelo usuário em centavos sem passar por float.
 * Aceita "19,99", "19.99", "1.234,56", "R$ 10". Retorna null se inválido.
 */
export function parseBRLToCents(input: string): number | null {
  const cleaned = input.replace(/R\$/i, "").replace(/\s/g, "");
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const reais = (match[1] ?? "").replace(/\./g, "");
  const centavos = (match[2] ?? "").padEnd(2, "0");
  const total = Number(reais) * 100 + Number(centavos);
  return Number.isSafeInteger(total) ? total : null;
}
