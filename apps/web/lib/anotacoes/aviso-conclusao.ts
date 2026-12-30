import type { Aviso } from "@/components/painel/AvisoFlutuante";

/** O que dizer depois de concluir ou reabrir, no card e na tela da anotação. */
export function avisoDaConclusao(concluida: boolean, erro: string | undefined): Aviso {
  if (erro) return { texto: erro, isErro: true };
  return { texto: concluida ? "Anotação concluída" : "Anotação reaberta" };
}
