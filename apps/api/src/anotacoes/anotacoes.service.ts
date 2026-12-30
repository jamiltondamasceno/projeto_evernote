import { Prisma } from "@app/database";
import { ANOTACOES_POR_PAGINA, type ConsultaAnotacoes, type ListaAnotacoes } from "@app/shared";
import { Injectable } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service.js";
import { escaparCuringas, resumir } from "./texto.js";

@Injectable()
export class AnotacoesService {
  constructor(private readonly prisma: PrismaService) {}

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
          select: { id: true, titulo: true, descricao: true, concluida: true, criadoEm: true },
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
      anotacoes: anotacoes.map(({ descricao, criadoEm, ...anotacao }) => ({
        ...anotacao,
        resumo: resumir(descricao),
        criadoEm: criadoEm.toISOString(),
      })),
      total,
    };
  }
}
