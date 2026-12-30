import { Prisma } from "@app/database";
import {
  ANOTACOES_POR_PAGINA,
  type ConsultaAnotacoes,
  type DadosAnotacao,
  type IdAnotacao,
  type ListaAnotacoes,
} from "@app/shared";
import { Injectable } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service.js";
import { ImagemNaoEncontradaError } from "./anotacoes.errors.js";
import { type ArquivoImagem, ImagensService } from "./imagens.service.js";
import { escaparCuringas, resumir } from "./texto.js";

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

  /** Imagem de uma anotação da própria pessoa. Os outros casos são todos "não encontrada". */
  async abrirImagem(usuarioId: string, id: string): Promise<ArquivoImagem> {
    const anotacao = await this.prisma.anotacao.findFirst({
      where: { id, usuarioId, deletadoEm: null },
      select: { imagem: true },
    });
    const arquivo = anotacao?.imagem && (await this.imagens.abrir(anotacao.imagem));
    if (!arquivo) throw new ImagemNaoEncontradaError();
    return arquivo;
  }

  /** Uma página das anotações da pessoa, da mais recente para a mais antiga. */
  async listar(usuarioId: string, { busca, pagina }: ConsultaAnotacoes): Promise<ListaAnotacoes> {
    const where: Prisma.AnotacaoWhereInput = {
      usuarioId,
      deletadoEm: null,
      ...(busca ? { titulo: { contains: escaparCuringas(busca), mode: "insensitive" } } : {}),
    };

    // As duas consultas enxergam o mesmo instante: o total sempre combina com a página.
    const [anotacoes, total] = await this.prisma.$transaction(
      [
        this.prisma.anotacao.findMany({
          where,
          select: { id: true, titulo: true, descricao: true, concluida: true, imagem: true, criadoEm: true },
          // O id desempata datas iguais: sem ele, um item poderia mudar de página entre dois pedidos.
          orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
          skip: (pagina - 1) * ANOTACOES_POR_PAGINA,
          take: ANOTACOES_POR_PAGINA,
        }),
        this.prisma.anotacao.count({ where }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    return {
      anotacoes: anotacoes.map(({ descricao, imagem, criadoEm, ...anotacao }) => ({
        ...anotacao,
        temImagem: imagem !== null,
        resumo: resumir(descricao),
        criadoEm: criadoEm.toISOString(),
      })),
      total,
    };
  }
}
