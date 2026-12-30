import { MENSAGEM_IMAGEM_GRANDE, MENSAGEM_IMAGEM_TIPO, TAMANHO_MAXIMO_IMAGEM, TIPOS_IMAGEM } from "@app/shared";

/**
 * Primeira conferência, no navegador, para avisar antes do envio. O tipo aqui é só o que o
 * sistema da pessoa informa (pode vir vazio); quem confere o conteúdo é a api.
 */
export function validarImagem({ size, type }: Pick<File, "size" | "type">): string | undefined {
  if (size > TAMANHO_MAXIMO_IMAGEM) return MENSAGEM_IMAGEM_GRANDE;
  const isTipoAceito = type === "" || TIPOS_IMAGEM.some((tipo) => tipo === type);
  return size === 0 || !isTipoAceito ? MENSAGEM_IMAGEM_TIPO : undefined;
}
