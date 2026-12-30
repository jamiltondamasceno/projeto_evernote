import { randomBytes } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";

/** PNG verdadeiro, de uma cor só (verde). `enchimento` acrescenta bytes que o navegador ignora. */
export function criarPng(largura = 400, altura = 300, enchimento = 0): Buffer {
  const bloco = (tipo: string, dados: Buffer) => {
    const corpo = Buffer.concat([Buffer.from(tipo), dados]);
    const tamanho = Buffer.alloc(4);
    tamanho.writeUInt32BE(dados.length);
    const soma = Buffer.alloc(4);
    soma.writeUInt32BE(crc32(corpo));
    return Buffer.concat([tamanho, corpo, soma]);
  };
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(largura, 0);
  cabecalho.writeUInt32BE(altura, 4);
  cabecalho.set([8, 2], 8);
  const linha = Buffer.concat([Buffer.from([0]), Buffer.alloc(largura * 3, Buffer.from([0, 168, 45]))]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco("IHDR", cabecalho),
    ...(enchimento ? [bloco("teSt", randomBytes(enchimento))] : []),
    bloco("IDAT", deflateSync(Buffer.concat(Array<Buffer>(altura).fill(linha)))),
    bloco("IEND", Buffer.alloc(0)),
  ]);
}
/** Arquivo para setInputFiles. */
export const png = (buffer = criarPng()) => ({ name: "férias.png", mimeType: "image/png", buffer });

/** Para usar com `locator.evaluate`: a imagem chegou e é válida. */
export const isCarregada = (imagem: HTMLImageElement) => imagem.complete && imagem.naturalWidth > 0;
