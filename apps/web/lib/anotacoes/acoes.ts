"use server";

import {
  type AnotacaoResumida,
  ANOTACOES_POR_PAGINA,
  type ConsultaAnotacoes,
  consultaAnotacoesSchema,
  type DadosAnotacao,
  dadosAnotacaoSchema,
  idAnotacaoSchema,
  type ListaAnotacoes,
} from "@app/shared";
import { redirect, unstable_rethrow } from "next/navigation";

import { ApiRequestError } from "@/lib/api/client";
import { apiFetchComSessao } from "@/lib/auth/sessao";
import { avisar } from "@/lib/avisar";
import { errosPorCampo } from "@/lib/erros-por-campo";

import { buscarAnotacoes } from "./consultas";
import { ERRO_AO_SALVAR, type EstadoAnotacao } from "./estado-formulario";

/** Folga para a imagem: um prazo estourado com a anotação já criada levaria a pessoa a repetir. */
const PRAZO_ENVIO_MS = 30_000;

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
    if (error.status === 429) return { mensagem: error.message };
    const erros = errosPorCampo(error.body.details ?? []);
    if (["titulo", "descricao", "concluida", "imagem"].some((campo) => campo in erros)) return { erros };
  }
  console.error("Falha ao criar anotação:", error instanceof Error ? error.name : "erro desconhecido");
  return { mensagem: ERRO_AO_SALVAR };
}
