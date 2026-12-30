import type { ListaAnotacoes } from "@app/shared";

let conclusoes = 0;
const vistas = new WeakMap<ListaAnotacoes, number>();

/** Avisa que uma anotação foi concluída ou reaberta no painel. */
export function registrarConclusao(): void {
  conclusoes++;
}

/**
 * Diz se a lista já tinha aparecido antes da última conclusão. Ao voltar no navegador para outro
 * filtro, o Next reapresenta a lista que tinha guardado, com a situação antiga das anotações.
 */
export function isListaDesatualizada(lista: ListaAnotacoes): boolean {
  const vista = vistas.get(lista) ?? conclusoes;
  vistas.set(lista, vista);
  return vista < conclusoes;
}
