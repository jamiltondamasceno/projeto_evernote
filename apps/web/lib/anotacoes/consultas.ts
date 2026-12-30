import "server-only";

import {
  type Anotacao,
  anotacaoSchema,
  type ConsultaAnotacoes,
  idAnotacaoSchema,
  type ListaAnotacoes,
  listaAnotacoesSchema,
} from "@app/shared";
import { notFound, redirect } from "next/navigation";

import { ApiRequestError } from "@/lib/api/client";
import { apiFetchComSessao } from "@/lib/auth/sessao";

/** Uma página das anotações da pessoa logada. Se a sessão acabou, leva a /entrar. */
export async function buscarAnotacoes({ busca, situacao, pagina }: ConsultaAnotacoes): Promise<ListaAnotacoes> {
  const parametros = new URLSearchParams({ busca, situacao, pagina: String(pagina) });
  try {
    return await apiFetchComSessao(`/anotacoes?${parametros}`, listaAnotacoesSchema);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) redirect("/entrar");
    throw error;
  }
}

/**
 * Uma anotação da pessoa logada. Inexistente, excluída, de outra pessoa ou com id inválido:
 * mostra sempre a mesma página 404.
 */
export async function buscarAnotacao(id: string): Promise<Anotacao> {
  if (!idAnotacaoSchema.safeParse({ id }).success) notFound();
  try {
    return await apiFetchComSessao(`/anotacoes/${id}`, anotacaoSchema);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) redirect("/entrar");
    if (error instanceof ApiRequestError && error.status === 404) notFound();
    throw error;
  }
}
