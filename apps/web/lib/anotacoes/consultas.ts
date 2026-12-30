import "server-only";

import { type ConsultaAnotacoes, type ListaAnotacoes, listaAnotacoesSchema } from "@app/shared";
import { redirect } from "next/navigation";

import { ApiRequestError } from "@/lib/api/client";
import { apiFetchComSessao } from "@/lib/auth/sessao";

/** Uma página das anotações da pessoa logada. Se a sessão acabou, leva a /entrar. */
export async function buscarAnotacoes({ busca, pagina }: ConsultaAnotacoes): Promise<ListaAnotacoes> {
  const parametros = new URLSearchParams({ busca, pagina: String(pagina) });
  try {
    return await apiFetchComSessao(`/anotacoes?${parametros}`, listaAnotacoesSchema);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) redirect("/entrar");
    throw error;
  }
}
