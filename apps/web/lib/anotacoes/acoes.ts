"use server";

import {
  type AnotacaoResumida,
  anotacaoSchema,
  ANOTACOES_POR_PAGINA,
  type ConsultaAnotacoes,
  consultaAnotacoesSchema,
  type DadosAnotacao,
  dadosAnotacaoSchema,
  type FiltrosAnotacoes,
  idAnotacaoSchema,
  type ListaAnotacoes,
} from "@app/shared";
import { redirect, RedirectType, unstable_rethrow } from "next/navigation";
import { z } from "zod";

import { ApiRequestError } from "@/lib/api/client";
import { apiFetchComSessao } from "@/lib/auth/sessao";
import { avisar } from "@/lib/avisar";
import { errosPorCampo } from "@/lib/erros-por-campo";

import { buscarAnotacoes } from "./consultas";
import {
  ERRO_AO_CONCLUIR,
  ERRO_AO_EXCLUIR,
  ERRO_AO_SALVAR,
  ERRO_NAO_ENCONTRADA,
  type EstadoAnotacao,
  type ResultadoAcao,
} from "./estado-formulario";

/** Folga para a imagem: um prazo estourado com a anotação já criada levaria a pessoa a repetir. */
const PRAZO_ENVIO_MS = 30_000;

/** `isListaInteira`: as anotações substituem as que estão na tela, em vez de entrar no fim. */
export type MaisAnotacoes = ListaAnotacoes & { isListaInteira: boolean };

/**
 * Continuação da lista. `naTela` é o que a pessoa está vendo: quantas anotações e o total. Se o
 * total mudou, anotações entraram ou saíram desde então, as páginas andaram e a continuação
 * poderia pular itens. Nesse caso a lista é relida desde o começo. Devolve null se não der para
 * carregar.
 */
export async function carregarMaisAnotacoes(
  filtros: FiltrosAnotacoes,
  naTela: { quantidade: number; total: number },
): Promise<MaisAnotacoes | null> {
  const { quantidade, total } = naTela;
  const validacao = consultaAnotacoesSchema.safeParse({
    ...filtros,
    pagina: Math.ceil(quantidade / ANOTACOES_POR_PAGINA) + 1,
  });
  if (!validacao.success) return null;

  try {
    const { pagina } = validacao.data;
    // Anotações que saíram da tela ao serem concluídas deixam a última página incompleta: ela
    // é relida, porque as seguintes andaram para trás. As repetidas ficam por conta da tela.
    const isPaginaCompleta = quantidade % ANOTACOES_POR_PAGINA === 0;
    const continuacao = await buscarPaginas(validacao.data, isPaginaCompleta ? pagina : pagina - 1);
    if (continuacao.total === total) return { ...continuacao, isListaInteira: false };
    return { ...(await buscarPaginas(validacao.data, 1)), isListaInteira: true };
  } catch (error) {
    unstable_rethrow(error); // o redirect para /entrar não é falha
    console.error("Falha ao carregar mais anotações:", error instanceof Error ? error.name : "erro desconhecido");
    return null;
  }
}

/**
 * Da página `primeira` até a da consulta. Uma de cada vez, parando na última: o valor recebido
 * não vira uma rajada de chamadas à api.
 */
async function buscarPaginas(consulta: ConsultaAnotacoes, primeira: number): Promise<ListaAnotacoes> {
  const anotacoes: AnotacaoResumida[] = [];
  let total = 0;
  for (let pagina = primeira; pagina <= consulta.pagina; pagina++) {
    const lida = await buscarAnotacoes({ ...consulta, pagina });
    anotacoes.push(...lida.anotacoes);
    total = lida.total;
    if (lida.anotacoes.length < ANOTACOES_POR_PAGINA) break;
  }
  return { anotacoes, total };
}

/** Cria a anotação e volta ao painel. Só devolve algo quando não deu para salvar. */
export async function criarAnotacao(formData: FormData): Promise<EstadoAnotacao> {
  const dados = dadosAnotacaoSchema.safeParse(Object.fromEntries(formData));
  if (!dados.success) return { erros: errosPorCampo(dados.error.issues) };

  try {
    await apiFetchComSessao("/anotacoes", idAnotacaoSchema, {
      method: "POST",
      body: montarEnvio(dados.data, formData.get("imagem")),
      timeoutMs: PRAZO_ENVIO_MS,
    });
  } catch (error) {
    return estadoDoErro(error);
  }
  await avisar("anotacao-criada");
  redirect("/anotacoes");
}

/** Salva a edição e volta à anotação. Só devolve algo quando não deu para salvar. */
export async function salvarAnotacao(id: string, formData: FormData): Promise<EstadoAnotacao> {
  if (!idAnotacaoSchema.safeParse({ id }).success) return { mensagem: ERRO_NAO_ENCONTRADA };
  const dados = dadosAnotacaoSchema.safeParse(Object.fromEntries(formData));
  if (!dados.success) return { erros: errosPorCampo(dados.error.issues) };

  const envio = montarEnvio(dados.data, formData.get("imagem"));
  // Uma imagem nova já substitui a atual.
  if (formData.get("removerImagem") === "true" && !envio.has("imagem")) envio.set("removerImagem", "true");
  try {
    await apiFetchComSessao(`/anotacoes/${id}`, anotacaoSchema, {
      method: "PATCH",
      body: envio,
      timeoutMs: PRAZO_ENVIO_MS,
    });
  } catch (error) {
    return estadoDoErro(error);
  }
  await avisar("anotacao-salva");
  // Troca o endereço em vez de acrescentar: voltar não reabre o formulário já salvo.
  redirect(`/anotacoes/${id}`, RedirectType.replace);
}

/**
 * Conclui ou reabre. Recebe o estado desejado, e não um "inverter": repetir o pedido é seguro.
 * Não atualiza a tela: quem chama decide como, para a lista não perder as páginas já carregadas.
 */
export async function definirConclusao(id: string, concluida: boolean): Promise<ResultadoAcao> {
  const validacao = z.object({ ...idAnotacaoSchema.shape, concluida: z.boolean() }).safeParse({ id, concluida });
  if (!validacao.success) return { erro: ERRO_AO_CONCLUIR };
  try {
    await apiFetchComSessao(`/anotacoes/${id}`, anotacaoSchema, { method: "PATCH", body: { concluida } });
    return {};
  } catch (error) {
    return resultadoDoErro(error, ERRO_AO_CONCLUIR);
  }
}

/** Exclui e volta ao painel. Só devolve algo quando não deu para excluir. */
export async function excluirAnotacao(id: string): Promise<ResultadoAcao> {
  if (!idAnotacaoSchema.safeParse({ id }).success) return { erro: ERRO_NAO_ENCONTRADA };
  try {
    await apiFetchComSessao(`/anotacoes/${id}`, z.undefined(), { method: "DELETE" });
  } catch (error) {
    return resultadoDoErro(error, ERRO_AO_EXCLUIR);
  }
  // Além do aviso, gravar o cookie descarta as telas guardadas no navegador: voltar não
  // mostra a anotação excluída como se ainda existisse.
  await avisar("anotacao-excluida");
  redirect("/anotacoes", RedirectType.replace);
}

function montarEnvio({ titulo, descricao, concluida }: DadosAnotacao, imagem: FormDataEntryValue | null): FormData {
  const envio = new FormData();
  envio.set("titulo", titulo);
  envio.set("descricao", descricao);
  envio.set("concluida", String(concluida));
  // Sem escolha, o navegador manda um arquivo vazio. O nome original não interessa à api.
  if (imagem instanceof File && imagem.size > 0) envio.set("imagem", imagem, "imagem");
  return envio;
}

function estadoDoErro(error: unknown): EstadoAnotacao {
  if (error instanceof ApiRequestError) {
    // Levar a /entrar jogaria fora o que a pessoa escreveu.
    if (error.status === 401) {
      return { mensagem: "Sua sessão terminou. Entre de novo em outra aba e clique em Salvar aqui." };
    }
    const mensagem = mensagemConhecida(error);
    if (mensagem) return { mensagem };
    const erros = errosPorCampo(error.body.details ?? []);
    if (["titulo", "descricao", "concluida", "imagem"].some((campo) => campo in erros)) return { erros };
  }
  console.error("Falha ao salvar anotação:", error instanceof Error ? error.name : "erro desconhecido");
  return { mensagem: ERRO_AO_SALVAR };
}

function resultadoDoErro(error: unknown, erroGeral: string): ResultadoAcao {
  if (error instanceof ApiRequestError) {
    // Aqui não há texto digitado a perder.
    if (error.status === 401) redirect("/entrar");
    const mensagem = mensagemConhecida(error);
    if (mensagem) return { erro: mensagem };
  }
  console.error("Falha ao alterar anotação:", error instanceof Error ? error.name : "erro desconhecido");
  return { erro: erroGeral };
}

/** Erros da api que têm explicação própria na tela. */
function mensagemConhecida({ status, message }: ApiRequestError): string | undefined {
  if (status === 404) return ERRO_NAO_ENCONTRADA;
  return status === 429 ? message : undefined;
}
