import { Prisma } from "@app/database";
import {
  type AlteracaoAnotacao,
  type Anotacao,
  ANOTACOES_POR_PAGINA,
  type ConsultaAnotacoes,
  type DadosAnotacao,
  type IdAnotacao,
  type ListaAnotacoes,
} from "@app/shared";
import { Injectable } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service.js";
import {
  AnotacaoNaoEncontradaError,
  ImagemNaoEncontradaError,
  NadaAAlterarError,
  TrocaERemocaoDeImagemError,
} from "./anotacoes.errors.js";
import { type ArquivoImagem, ImagensService } from "./imagens.service.js";
import { caracteresEspeciais, type Localizador, localizarTermo, resumir } from "./texto.js";

const CAMPOS_ANOTACAO = {
  id: true,
  titulo: true,
  descricao: true,
  concluida: true,
  imagem: true,
  criadoEm: true,
  atualizadoEm: true,
} satisfies Prisma.AnotacaoSelect;

type LinhaAnotacao = Prisma.AnotacaoGetPayload<{ select: typeof CAMPOS_ANOTACAO }>;

/** Filtro de toda leitura e escrita de uma anotação: só a da própria pessoa e não excluída. */
const daPessoa = (usuarioId: string, id: string) => ({ id, usuarioId, deletadoEm: null }) satisfies Prisma.AnotacaoWhereInput;

/** Forma em que dois textos são comparados na busca: sem acento e em minúsculas. */
const semAcento = (texto: Prisma.Sql | string) => Prisma.sql`lower(unaccent(${texto}))`;

/** O nome do arquivo é aleatório e muda a cada envio: o começo dele basta para diferenciar. */
const versaoDaImagem = (imagem: string | null) => imagem && imagem.slice(0, 8);

const paraResposta = ({ imagem, criadoEm, atualizadoEm, ...anotacao }: LinhaAnotacao): Anotacao => ({
  ...anotacao,
  versaoImagem: versaoDaImagem(imagem),
  criadoEm: criadoEm.toISOString(),
  atualizadoEm: atualizadoEm.toISOString(),
});

@Injectable()
export class AnotacoesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly imagens: ImagensService,
  ) {}

  /** `imagem` é o conteúdo do arquivo enviado, ainda não conferido. */
  async criar(usuarioId: string, { titulo, descricao, concluida }: DadosAnotacao, imagem?: Buffer): Promise<IdAnotacao> {
    const nomeImagem = imagem && (await this.imagens.salvar(imagem));
    try {
      return await this.prisma.anotacao.create({
        data: { usuarioId, titulo, descricao, concluida, imagem: nomeImagem },
        select: { id: true },
      });
    } catch (error) {
      if (nomeImagem) await this.imagens.apagar(nomeImagem);
      throw error;
    }
  }

  async obter(usuarioId: string, id: string): Promise<Anotacao> {
    return paraResposta(await this.buscar(usuarioId, id));
  }

  /** Altera só o que foi informado. `imagem` é o conteúdo do arquivo novo, ainda não conferido. */
  async alterar(
    usuarioId: string,
    id: string,
    { removerImagem = false, ...dados }: AlteracaoAnotacao,
    imagem?: Buffer,
  ): Promise<Anotacao> {
    if (imagem && removerImagem) throw new TrocaERemocaoDeImagemError();
    if (imagem || removerImagem) return this.alterarComImagem(usuarioId, id, dados, imagem);
    if (Object.keys(dados).length === 0) throw new NadaAAlterarError();

    const alterada = await this.gravar(daPessoa(usuarioId, id), dados);
    if (!alterada) throw new AnotacaoNaoEncontradaError();
    return paraResposta(alterada);
  }

  /** Soft delete. O arquivo da imagem fica, porque a anotação continua no banco. */
  async excluir(usuarioId: string, id: string): Promise<void> {
    const { count } = await this.prisma.anotacao.updateMany({
      where: daPessoa(usuarioId, id),
      data: { deletadoEm: new Date() },
    });
    if (count === 0) throw new AnotacaoNaoEncontradaError();
  }

  /** Troca a imagem ou, sem `conteudo`, remove. O arquivo antigo só é apagado depois de gravar no banco. */
  private async alterarComImagem(
    usuarioId: string,
    id: string,
    dados: Prisma.AnotacaoUpdateManyMutationInput,
    conteudo?: Buffer,
  ): Promise<Anotacao> {
    let { imagem: antiga } = await this.buscar(usuarioId, id);
    const nova = conteudo ? await this.imagens.salvar(conteudo) : null;

    let alterada: LinhaAnotacao | undefined;
    try {
      // Só grava se a imagem ainda for a que foi lida: em trocas simultâneas, cada arquivo
      // substituído é apagado uma única vez, por quem o substituiu. Se outro pedido trocou
      // antes, lê de novo; se a anotação foi excluída, a leitura responde 404.
      while (!(alterada = await this.gravar({ ...daPessoa(usuarioId, id), imagem: antiga }, { ...dados, imagem: nova }))) {
        ({ imagem: antiga } = await this.buscar(usuarioId, id));
      }
    } catch (error) {
      if (nova) await this.imagens.apagar(nova);
      throw error;
    }
    if (antiga) await this.imagens.apagar(antiga);
    return paraResposta(alterada);
  }

  private async buscar(usuarioId: string, id: string): Promise<LinhaAnotacao> {
    const anotacao = await this.prisma.anotacao.findFirst({ where: daPessoa(usuarioId, id), select: CAMPOS_ANOTACAO });
    if (!anotacao) throw new AnotacaoNaoEncontradaError();
    return anotacao;
  }

  /** O filtro vai no próprio UPDATE: nada muda entre conferir o dono e gravar. */
  private async gravar(
    where: Prisma.AnotacaoWhereInput,
    data: Prisma.AnotacaoUpdateManyMutationInput,
  ): Promise<LinhaAnotacao | undefined> {
    const [anotacao] = await this.prisma.anotacao.updateManyAndReturn({ where, data, select: CAMPOS_ANOTACAO });
    return anotacao;
  }

  /** Imagem de uma anotação da própria pessoa. Os outros casos são todos "não encontrada". */
  async abrirImagem(usuarioId: string, id: string): Promise<ArquivoImagem> {
    const anotacao = await this.prisma.anotacao.findFirst({
      where: daPessoa(usuarioId, id),
      select: { imagem: true },
    });
    const arquivo = anotacao?.imagem && (await this.imagens.abrir(anotacao.imagem));
    if (!arquivo) throw new ImagemNaoEncontradaError();
    return arquivo;
  }

  /** Uma página das anotações da pessoa, da mais recente para a mais antiga. */
  async listar(usuarioId: string, { busca, situacao, pagina }: ConsultaAnotacoes): Promise<ListaAnotacoes> {
    const filtroSituacao =
      situacao === "todas" ? Prisma.empty : Prisma.sql`AND "concluida" = ${situacao === "concluidas"}`;
    // strpos, e não LIKE: `%`, `_` e `\` são texto comum, mesmo quando é o unaccent que os produz.
    const contemBusca = (coluna: Prisma.Sql) => Prisma.sql`strpos(${semAcento(coluna)}, ${semAcento(busca)}) > 0`;
    const filtroBusca = busca
      ? Prisma.sql`AND (${contemBusca(Prisma.sql`"titulo"`)} OR ${contemBusca(Prisma.sql`"descricao"`)})`
      : Prisma.empty;

    // Tudo enxerga o mesmo instante: o total sempre combina com a página.
    const { total, linhas } = await this.prisma.$transaction(
      async (transacao) => {
        // MATERIALIZED: o texto das anotações é percorrido uma vez só, para a página e para o total.
        const [encontradas] = await transacao.$queryRaw<[{ total: number; ids: string[] }]>`
          WITH encontradas AS MATERIALIZED (
            SELECT "id", "criadoEm" FROM "Anotacao"
            WHERE "usuarioId" = ${usuarioId}::uuid AND "deletadoEm" IS NULL ${filtroSituacao} ${filtroBusca}
          )
          SELECT
            (SELECT count(*)::int FROM encontradas) AS "total",
            ARRAY(
              SELECT "id" FROM encontradas
              -- O id desempata datas iguais: sem ele, um item poderia mudar de página entre dois pedidos.
              ORDER BY "criadoEm" DESC, "id" DESC
              LIMIT ${ANOTACOES_POR_PAGINA} OFFSET ${(pagina - 1) * ANOTACOES_POR_PAGINA}
            ) AS "ids"`;
        const linhas = await transacao.anotacao.findMany({
          where: { id: { in: encontradas.ids }, usuarioId, deletadoEm: null },
          select: { id: true, titulo: true, descricao: true, concluida: true, imagem: true, criadoEm: true },
          orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
        });
        return { total: encontradas.total, linhas };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    const localizar = await this.criarLocalizador(
      busca,
      linhas.flatMap(({ titulo, descricao }) => [titulo, descricao]),
    );
    return {
      anotacoes: linhas.map(({ titulo, descricao, imagem, criadoEm, ...anotacao }) => {
        const resumo = resumir(descricao, localizar);
        return {
          ...anotacao,
          titulo,
          destaquesTitulo: localizar(titulo),
          resumo: resumo.texto,
          destaquesResumo: resumo.destaques,
          versaoImagem: versaoDaImagem(imagem),
          criadoEm: criadoEm.toISOString(),
        };
      }),
      total,
    };
  }

  /** Quem decide o que é "igual sem acento" é o banco: o destaque marca exatamente o que a busca encontrou. */
  private async criarLocalizador(busca: string, textos: string[]): Promise<Localizador> {
    if (!busca) return () => [];
    const pedacos = [busca, ...caracteresEspeciais(textos)];
    const linhas = await this.prisma.$queryRaw<{ original: string; normalizado: string }[]>`
      SELECT "original", ${semAcento(Prisma.sql`"original"`)} AS "normalizado"
      FROM unnest(${pedacos}::text[]) AS "original"`;
    const normalizados = new Map(linhas.map(({ original, normalizado }) => [original, normalizado]));
    return (texto) => localizarTermo(texto, normalizados.get(busca) ?? "", normalizados);
  }
}
