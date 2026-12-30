import { describe, expect, it } from "vitest";

import { JPG, PNG, WEBP } from "../../test/support/imagens.js";
import { identificarImagem } from "./tipo-imagem.js";

describe("identificarImagem", () => {
  it.each([
    ["image/jpeg", JPG],
    ["image/png", PNG],
    ["image/webp", WEBP],
  ])("reconhece %s pelos primeiros bytes", (tipo, conteudo) => {
    expect(identificarImagem(conteudo)).toBe(tipo);
  });

  it.each([
    ["vazio", Buffer.alloc(0)],
    ["GIF", Buffer.from("GIF89a......")],
    ["SVG", Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>")],
    ["áudio WAV, que também é RIFF", Buffer.from("RIFF\x06\0\0\0WAVEfmt ")],
    ["PNG cortado", PNG.subarray(0, 7)],
  ])("recusa %s", (_caso, conteudo) => {
    expect(identificarImagem(conteudo)).toBeNull();
  });
});
