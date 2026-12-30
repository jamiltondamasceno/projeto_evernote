import type { TipoImagem } from "@app/shared";

const ASSINATURA_JPG = Buffer.from([0xff, 0xd8, 0xff]);
const ASSINATURA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Tipo da imagem pelos primeiros bytes. O nome e o tipo informados no envio não contam. */
export function identificarImagem(conteudo: Buffer): TipoImagem | null {
  if (conteudo.subarray(0, 3).equals(ASSINATURA_JPG)) return "image/jpeg";
  if (conteudo.subarray(0, 8).equals(ASSINATURA_PNG)) return "image/png";
  // "RIFF", 4 bytes com o tamanho e o formato, que separa o WebP de áudio e vídeo RIFF.
  const isWebp = conteudo.toString("latin1", 0, 4) === "RIFF" && conteudo.toString("latin1", 8, 12) === "WEBP";
  return isWebp ? "image/webp" : null;
}
