import { type Destaque, TAMANHO_MAXIMO_RESUMO } from "@app/shared";

/** Encontra a busca em um texto. As posições vêm em ordem e sem sobreposição. */
export type Localizador = (texto: string) => Destaque[];

/** Quanto do texto aparece antes da busca: pouco, para ela caber no card mesmo em tela estreita. */
const CONTEXTO_ANTES = 20;

// Um caractere como a pessoa vê: a letra com os acentos separados dela, ou o emoji com o que o
// modifica. O destaque nunca corta um deles ao meio.
const CARACTERE = /\P{M}[\p{M}\p{Emoji_Modifier}]*(?:\u200D\P{M}[\p{M}\p{Emoji_Modifier}]*)*|\p{M}+/gu;
const isAscii = (caractere: string) => caractere.length === 1 && caractere < "\x80";

/** Caracteres distintos cuja forma sem acento só o banco sabe dizer. */
export function caracteresEspeciais(textos: string[]): Set<string> {
  return new Set(textos.flatMap((texto) => texto.match(CARACTERE) ?? []).filter((c) => !isAscii(c)));
}

/**
 * Onde o termo, já normalizado, aparece no texto original. `normalizados` traz a forma de cada
 * caractere especial, que pode ter outro tamanho: "ß" vira "ss", e um acento separado some.
 */
export function localizarTermo(
  texto: string,
  termo: string,
  normalizados: ReadonlyMap<string, string>,
): Destaque[] {
  if (!termo) return [];
  let normalizado = "";
  /** Para cada posição do texto normalizado, o caractere original de onde ela veio. */
  const origens: Destaque[] = [];
  for (const { 0: caractere, index: inicio } of texto.matchAll(CARACTERE)) {
    const origem = { inicio, fim: inicio + caractere.length };
    const forma = normalizados.get(caractere) ?? caractere.toLowerCase();
    normalizado += forma;
    for (let i = 0; i < forma.length; i++) origens.push(origem);
  }

  const destaques: Destaque[] = [];
  let posicao = normalizado.indexOf(termo);
  while (posicao >= 0) {
    const inicio = origens[posicao]?.inicio ?? 0;
    const fim = origens[posicao + termo.length - 1]?.fim ?? texto.length;
    const anterior = destaques.at(-1);
    // Vizinhos viram um só; dois achados no mesmo caractere ("s" em "ß") também.
    if (anterior && inicio <= anterior.fim) anterior.fim = fim;
    else destaques.push({ inicio, fim });
    posicao = normalizado.indexOf(termo, posicao + termo.length);
  }
  return destaques;
}

/**
 * Parte da descrição que vai para o card: o começo ou, se a busca só aparece mais adiante, o
 * trecho em volta dela, com reticências na frente.
 */
export function resumir(descricao: string, localizar: Localizador): { texto: string; destaques: Destaque[] } {
  const achado = localizar(descricao)[0]?.inicio ?? 0;
  if (achado <= CONTEXTO_ANTES) {
    const texto = cortar(descricao);
    return { texto, destaques: localizar(texto) };
  }
  const trecho = cortar(descricao.slice(inicioDoTrecho(descricao, achado)));
  return {
    texto: `…${trecho}`,
    destaques: localizar(trecho).map(({ inicio, fim }) => ({ inicio: inicio + 1, fim: fim + 1 })),
  };
}

/** Limita o tamanho sem partir ao meio um emoji ou outro caractere de dois códigos. */
function cortar(texto: string): string {
  const inicio = texto.slice(0, TAMANHO_MAXIMO_RESUMO * 2);
  return Array.from(inicio).slice(0, TAMANHO_MAXIMO_RESUMO).join("");
}

/** Começo de uma palavra pouco antes do achado; em uma palavra longa, o de um caractere inteiro. */
function inicioDoTrecho(texto: string, achado: number): number {
  const minimo = achado - CONTEXTO_ANTES;
  const espaco = texto.slice(minimo, achado).search(/\s\S/);
  if (espaco >= 0) return minimo + espaco + 1;
  const sobra = /^[\p{M}\p{Emoji_Modifier}\u200D\uDC00-\uDFFF]+/u.exec(texto.slice(minimo, achado));
  return minimo + (sobra?.[0].length ?? 0);
}
