import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

import type { ListaAnotacoes } from "@app/shared";

import { PORTA_API_SIMULADA } from "./portas";

type Responder = (consulta: { busca: string; situacao: string; pagina: number }) => ListaAnotacoes | Promise<ListaAnotacoes>;

/**
 * Api de mentira para os estados que a verdadeira não produz sob comando: fora do ar,
 * lenta e com falha no meio da lista. Quem chama a api é o servidor do Next, então não
 * dá para interceptar o pedido no navegador.
 */
export class ApiSimulada {
  private servidor?: Server;

  /** Resposta de GET /anotacoes. Se lançar erro, a api responde 500. */
  responder: Responder = () => ({ anotacoes: [], total: 0 });

  async ligar(): Promise<void> {
    const servidor = createServer((pedido, resposta) => void this.atender(pedido, resposta));
    this.servidor = servidor;
    await new Promise<void>((pronto) => servidor.listen(PORTA_API_SIMULADA, pronto));
  }

  async desligar(): Promise<void> {
    const servidor = this.servidor;
    this.servidor = undefined;
    if (!servidor) return;
    servidor.closeAllConnections();
    await new Promise((pronto) => servidor.close(pronto));
  }

  private async atender({ url = "/" }: IncomingMessage, resposta: ServerResponse): Promise<void> {
    const { pathname, searchParams } = new URL(url, "http://api");
    const enviar = (status: number, corpo: object) =>
      resposta.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(corpo));
    if (pathname === "/autenticacao/usuario") return void enviar(200, { nome: "Ana Souza" });
    try {
      const consulta = {
        busca: searchParams.get("busca") ?? "",
        situacao: searchParams.get("situacao") ?? "",
        pagina: Number(searchParams.get("pagina")),
      };
      enviar(200, await this.responder(consulta));
    } catch {
      enviar(500, { statusCode: 500, code: "INTERNAL_ERROR", message: "Erro interno" });
    }
  }
}

/** Página de uma lista com `total` anotações, como a api devolveria. */
export function paginaDe(total: number, pagina: number): ListaAnotacoes {
  const inicio = (pagina - 1) * 20;
  const quantidade = Math.max(0, Math.min(20, total - inicio));
  return {
    total,
    anotacoes: Array.from({ length: quantidade }, (_, i) => ({
      id: `00000000-0000-7000-8000-${String(inicio + i + 1).padStart(12, "0")}`,
      titulo: `Nota ${inicio + i + 1}`,
      destaquesTitulo: [],
      resumo: "Começo da descrição",
      destaquesResumo: [],
      concluida: i % 3 === 0,
      versaoImagem: null,
      criadoEm: "2026-01-01T12:00:00.000Z",
    })),
  };
}
