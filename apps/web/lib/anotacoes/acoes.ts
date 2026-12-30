"use server";

import {
  type AnotacaoResumida,
  ANOTACOES_POR_PAGINA,
  type ConsultaAnotacoes,
  consultaAnotacoesSchema,
  type ListaAnotacoes,
} from "@app/shared";
import { unstable_rethrow } from "next/navigation";

import { buscarAnotacoes } from "./consultas";

/** `isListaInteira`: as anotações substituem as que estão na tela, em vez de entrar no fim. */
export type MaisAnotacoes = ListaAnotacoes & { isListaInteira: boolean };

/**
 * Página seguinte da lista. `totalNaTela` é o total que a pessoa está vendo: se ele mudou,
 * anotações entraram ou saíram desde então, as páginas andaram e a seguinte poderia pular
 * itens. Nesse caso a lista é relida desde o começo. Devolve null se não der para carregar.
 */
export async function carregarMaisAnotacoes(
  consulta: ConsultaAnotacoes,
  totalNaTela: number,
): Promise<MaisAnotacoes | null> {
  const validacao = consultaAnotacoesSchema.safeParse(consulta);
  if (!validacao.success) return null;

  try {
    const { busca, pagina } = validacao.data;
    const seguinte = await buscarAnotacoes({ busca, pagina });
    if (seguinte.total === totalNaTela) return { ...seguinte, isListaInteira: false };
    return { ...(await buscarAtePagina({ busca, pagina })), isListaInteira: true };
  } catch (error) {
    unstable_rethrow(error); // o redirect para /entrar não é falha
    console.error("Falha ao carregar mais anotações:", error instanceof Error ? error.name : "erro desconhecido");
    return null;
  }
}

/** Uma página de cada vez, parando na última: o valor recebido não vira uma rajada de chamadas à api. */
async function buscarAtePagina({ busca, pagina }: ConsultaAnotacoes): Promise<ListaAnotacoes> {
  const anotacoes: AnotacaoResumida[] = [];
  let total = 0;
  for (let atual = 1; atual <= pagina; atual++) {
    const lida = await buscarAnotacoes({ busca, pagina: atual });
    anotacoes.push(...lida.anotacoes);
    total = lida.total;
    if (lida.anotacoes.length < ANOTACOES_POR_PAGINA) break;
  }
  return { anotacoes, total };
}
