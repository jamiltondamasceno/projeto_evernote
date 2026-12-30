import { idAnotacaoSchema } from "@app/shared";

import { ApiRequestError } from "@/lib/api/client";
import { apiFetchFluxoComSessao } from "@/lib/auth/sessao";

/** Repassa a imagem da api, que decide se ela é da pessoa logada. */
export async function GET(pedido: Request, { params }: RouteContext<"/anotacoes/[id]/imagem">): Promise<Response> {
  const validacao = idAnotacaoSchema.safeParse(await params);
  if (!validacao.success) return semImagem(404);

  try {
    const { body, headers } = await apiFetchFluxoComSessao(`/anotacoes/${validacao.data.id}/imagem`, {
      signal: pedido.signal,
    });
    const resposta = new Response(body, { headers: { "cache-control": SEM_CACHE } });
    for (const nome of ["content-type", "content-length"]) {
      const valor = headers.get(nome);
      if (valor) resposta.headers.set(nome, valor);
    }
    return resposta;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status < 500) return semImagem(error.status);
    if (!pedido.signal.aborted) {
      console.error("Falha ao abrir imagem:", error instanceof Error ? error.name : "erro desconhecido");
    }
    return semImagem(502);
  }
}

/** O endereço é o mesmo para qualquer pessoa: nem o navegador pode guardar a resposta. */
const SEM_CACHE = "private, no-store";

function semImagem(status: number): Response {
  return new Response(null, { status, headers: { "cache-control": SEM_CACHE } });
}
