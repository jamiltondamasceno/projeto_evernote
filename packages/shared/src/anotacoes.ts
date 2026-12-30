import { z } from "zod";

export const ANOTACOES_POR_PAGINA = 20;
/** Impede saltos absurdos na consulta: são 200 mil anotações por pessoa. */
export const PAGINA_MAXIMA = 10_000;
export const TAMANHO_MAXIMO_BUSCA = 120;
/** Quanto da descrição a listagem devolve: o bastante para as 2 linhas do card. */
export const TAMANHO_MAXIMO_RESUMO = 300;

const vazioComoAusente = (valor: unknown) => (valor === "" ? undefined : valor);

/** Filtros de GET /anotacoes. Parâmetro ausente ou vazio usa o padrão. */
export const consultaAnotacoesSchema = z.object({
  busca: z
    .string("Informe a busca uma única vez, como texto")
    .trim()
    .max(TAMANHO_MAXIMO_BUSCA, `A busca pode ter no máximo ${TAMANHO_MAXIMO_BUSCA} caracteres`)
    // O PostgreSQL não aceita o caractere nulo em texto.
    .refine((busca) => !busca.includes("\0"), "A busca tem um caractere inválido")
    .default(""),
  pagina: z.preprocess(
    vazioComoAusente,
    z.coerce
      .number("A página precisa ser um número")
      .int("A página precisa ser um número inteiro")
      .min(1, "A primeira página é a 1")
      .max(PAGINA_MAXIMA, `A página pode ser no máximo ${PAGINA_MAXIMA}`)
      .default(1),
  ),
});

export type ConsultaAnotacoes = z.infer<typeof consultaAnotacoesSchema>;

/** O que o card do painel mostra de cada anotação. */
export const anotacaoResumidaSchema = z.object({
  id: z.uuid(),
  titulo: z.string(),
  /** Começo da descrição. */
  resumo: z.string(),
  concluida: z.boolean(),
  criadoEm: z.iso.datetime(),
});

export type AnotacaoResumida = z.infer<typeof anotacaoResumidaSchema>;

export const listaAnotacoesSchema = z.object({
  anotacoes: z.array(anotacaoResumidaSchema),
  /** Total de resultados da busca, somando todas as páginas. */
  total: z.number().int().min(0),
});

export type ListaAnotacoes = z.infer<typeof listaAnotacoesSchema>;
