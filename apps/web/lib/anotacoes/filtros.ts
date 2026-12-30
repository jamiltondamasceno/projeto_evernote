import { consultaAnotacoesSchema, type FiltrosAnotacoes } from "@app/shared";

export const SEM_FILTROS: FiltrosAnotacoes = { busca: "", situacao: "todas" };

/** Filtros do endereço. O que veio inválido fica no padrão e com a explicação em `erros`. */
export type FiltrosLidos = {
  filtros: FiltrosAnotacoes;
  erros: Partial<Record<keyof FiltrosAnotacoes, string>>;
};

const { busca: buscaSchema, situacao: situacaoSchema } = consultaAnotacoesSchema.shape;

/** Lê os parâmetros de /anotacoes. Um parâmetro repetido chega como lista e é inválido. */
export function lerFiltros(parametros: Record<string, string | string[] | undefined>): FiltrosLidos {
  const busca = buscaSchema.safeParse(parametros.busca);
  const situacao = situacaoSchema.safeParse(parametros.situacao);
  return {
    filtros: {
      busca: busca.data ?? SEM_FILTROS.busca,
      situacao: situacao.data ?? SEM_FILTROS.situacao,
    },
    erros: { busca: busca.error?.issues[0]?.message, situacao: situacao.error?.issues[0]?.message },
  };
}

/** O mesmo, a partir do endereço que está no navegador. */
export function lerFiltrosDoEndereco(parametros: Pick<URLSearchParams, "getAll">): FiltrosLidos {
  const ler = (nome: string) => {
    const valores = parametros.getAll(nome);
    return valores.length > 1 ? valores : valores[0];
  };
  return lerFiltros({ busca: ler("busca"), situacao: ler("situacao") });
}

/** Endereço do painel com os filtros. O que está no padrão fica de fora. */
export function enderecoAnotacoes({ busca, situacao }: FiltrosAnotacoes): string {
  const parametros = new URLSearchParams();
  if (busca !== SEM_FILTROS.busca) parametros.set("busca", busca);
  if (situacao !== SEM_FILTROS.situacao) parametros.set("situacao", situacao);
  return parametros.size > 0 ? `/anotacoes?${parametros}` : "/anotacoes";
}
