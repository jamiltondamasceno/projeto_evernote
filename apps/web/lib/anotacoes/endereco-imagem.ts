import type { Anotacao } from "@app/shared";

/**
 * Endereço da imagem, ou undefined se não houver. A versão muda quando a imagem é trocada: com
 * o mesmo endereço, o navegador continuaria mostrando a que já está na tela.
 */
export function enderecoImagem({ id, versaoImagem }: Pick<Anotacao, "id" | "versaoImagem">): string | undefined {
  return versaoImagem ? `/anotacoes/${id}/imagem?v=${encodeURIComponent(versaoImagem)}` : undefined;
}
