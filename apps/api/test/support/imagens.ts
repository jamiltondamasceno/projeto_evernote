import { readdir } from "node:fs/promises";

/** Menor conteúdo que cada formato reconhece: a assinatura e alguns bytes. */
export const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("pixels")]);
export const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("pixels")]);
export const WEBP = Buffer.from("RIFF\x06\0\0\0WEBPVP8 pixels", "latin1");

/** Arquivos na pasta temporária de imagens (definida em setup-env.ts). */
export async function arquivosSalvos(): Promise<string[]> {
  return readdir(process.env.PASTA_IMAGENS as string);
}
