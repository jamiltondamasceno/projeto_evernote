import { z } from "zod";

export const ANOTACOES_POR_PAGINA = 20;
/** Impede saltos absurdos na consulta: são 200 mil anotações por pessoa. */
export const PAGINA_MAXIMA = 10_000;
export const TAMANHO_MAXIMO_BUSCA = 120;
export const SITUACOES = ["todas", "ativas", "concluidas"] as const;
/** Quanto da descrição a listagem devolve: o bastante para as 2 linhas do card. */
export const TAMANHO_MAXIMO_RESUMO = 300;

export const TAMANHO_MAXIMO_TITULO = 120;
export const TAMANHO_MAXIMO_DESCRICAO = 10_000;
/** 5 MB. */
export const TAMANHO_MAXIMO_IMAGEM = 5 * 1024 * 1024;
export const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp"] as const;

export type TipoImagem = (typeof TIPOS_IMAGEM)[number];

export const MENSAGEM_IMAGEM_GRANDE = "A imagem pode ter no máximo 5 MB";
export const MENSAGEM_IMAGEM_TIPO = "Envie uma imagem JPG, PNG ou WebP";

export const AnotacaoErrorCode = {
  ANOTACAO_NAO_ENCONTRADA: "ANOTACAO_NAO_ENCONTRADA",
  IMAGEM_NAO_ENCONTRADA: "IMAGEM_NAO_ENCONTRADA",
} as const;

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
  /** Ativa é a anotação não concluída. */
  situacao: z.preprocess(
    vazioComoAusente,
    z.enum(SITUACOES, "A situação precisa ser todas, ativas ou concluidas").default("todas"),
  ),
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
export type FiltrosAnotacoes = Omit<ConsultaAnotacoes, "pagina">;
export type Situacao = FiltrosAnotacoes["situacao"];

/** O formulário multipart envia CRLF em cada quebra de linha; a tela conta só um caractere. */
const normalizarQuebras = (texto: string) => texto.replace(/\r\n?/g, "\n");
// O PostgreSQL não guarda o caractere nulo em texto.
const semCaractereNulo = (texto: string) => !texto.includes("\0");

const tituloSchema = z
  .string("Informe o título")
  .overwrite(normalizarQuebras)
  .trim()
  .min(1, "Informe o título")
  .max(TAMANHO_MAXIMO_TITULO, `O título pode ter no máximo ${TAMANHO_MAXIMO_TITULO} caracteres`)
  .refine(semCaractereNulo, "O título tem um caractere inválido");

const descricaoSchema = z
  .string("Informe a descrição uma única vez, como texto")
  .overwrite(normalizarQuebras)
  .max(TAMANHO_MAXIMO_DESCRICAO, "A descrição pode ter no máximo 10.000 caracteres")
  .refine(semCaractereNulo, "A descrição tem um caractere inválido");

/** Campos de texto do formulário de anotação, como chegam em multipart/form-data. */
export const dadosAnotacaoSchema = z.object({
  titulo: tituloSchema,
  descricao: descricaoSchema.default(""),
  /** Caixa desmarcada não é enviada. */
  concluida: z
    .enum(["true", "false"], "Informe true ou false")
    .default("false")
    .transform((valor) => valor === "true"),
});

export type DadosAnotacao = z.infer<typeof dadosAnotacaoSchema>;

/** Verdadeiro ou falso, em JSON ou como texto de multipart/form-data. */
const booleanoSchema = z
  .union([z.boolean(), z.enum(["true", "false"])], "Informe true ou false")
  .transform((valor) => String(valor) === "true");

export const MENSAGEM_NADA_A_ALTERAR = "Informe ao menos um campo para alterar";

/**
 * Campos de PATCH /anotacoes/:id. Só o que vier é alterado, e um campo desconhecido é recusado:
 * ignorá-lo faria um nome digitado errado parecer salvo. A imagem nova vem como arquivo.
 */
export const alteracaoAnotacaoSchema = z.strictObject(
  {
    titulo: tituloSchema.optional(),
    descricao: descricaoSchema.optional(),
    concluida: booleanoSchema.optional(),
    removerImagem: booleanoSchema.optional(),
  },
  {
    error: (problema) =>
      problema.code === "unrecognized_keys"
        ? `Campo desconhecido: ${problema.keys.join(", ")}`
        : MENSAGEM_NADA_A_ALTERAR,
  },
);

export type AlteracaoAnotacao = z.infer<typeof alteracaoAnotacaoSchema>;

/** Identificação de uma anotação na rota. */
export const idAnotacaoSchema = z.object({ id: z.uuid("Anotação inválida") });

export type IdAnotacao = z.infer<typeof idAnotacaoSchema>;

/** Muda quando a imagem é trocada, para a tela não reaproveitar a antiga; null quando não há imagem. */
const versaoImagemSchema = z.string().nullable();

/** Uma anotação inteira, como na tela dela. */
export const anotacaoSchema = z.object({
  id: z.uuid(),
  titulo: z.string(),
  descricao: z.string(),
  concluida: z.boolean(),
  versaoImagem: versaoImagemSchema,
  criadoEm: z.iso.datetime(),
  /** Última alteração de qualquer campo, inclusive concluir e reabrir. */
  atualizadoEm: z.iso.datetime(),
});

export type Anotacao = z.infer<typeof anotacaoSchema>;

/** Parte de um texto em que a busca foi encontrada: `texto.slice(inicio, fim)`. */
const destaqueSchema = z.object({ inicio: z.number().int().min(0), fim: z.number().int().min(0) });

export type Destaque = z.infer<typeof destaqueSchema>;

/** O que o card do painel mostra de cada anotação. */
export const anotacaoResumidaSchema = z.object({
  id: z.uuid(),
  titulo: z.string(),
  /** Em ordem e sem sobreposição; vazio sem busca. */
  destaquesTitulo: z.array(destaqueSchema),
  /** Começo da descrição ou, se a busca só aparece mais adiante, o trecho em volta dela. */
  resumo: z.string(),
  destaquesResumo: z.array(destaqueSchema),
  concluida: z.boolean(),
  versaoImagem: versaoImagemSchema,
  criadoEm: z.iso.datetime(),
});

export type AnotacaoResumida = z.infer<typeof anotacaoResumidaSchema>;

export const listaAnotacoesSchema = z.object({
  anotacoes: z.array(anotacaoResumidaSchema),
  /** Total de resultados da busca e do filtro, somando todas as páginas. */
  total: z.number().int().min(0),
});

export type ListaAnotacoes = z.infer<typeof listaAnotacoesSchema>;
