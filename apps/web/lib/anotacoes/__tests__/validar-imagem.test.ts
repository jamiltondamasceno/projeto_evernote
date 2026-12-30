import { describe, expect, it } from "vitest";

import { validarImagem } from "../validar-imagem";

const LIMITE = 5 * 1024 * 1024;

describe("validarImagem", () => {
  it.each(["image/jpeg", "image/png", "image/webp", ""])("aceita até 5 MB do tipo %j", (type) => {
    expect(validarImagem({ size: LIMITE, type })).toBeUndefined();
  });

  it("recusa acima de 5 MB", () => {
    expect(validarImagem({ size: LIMITE + 1, type: "image/png" })).toBe("A imagem pode ter no máximo 5 MB");
  });

  it.each([
    [1, "image/gif"],
    [1, "application/pdf"],
    [0, "image/png"],
  ])("recusa arquivo de %i byte(s) do tipo %s", (size, type) => {
    expect(validarImagem({ size, type })).toBe("Envie uma imagem JPG, PNG ou WebP");
  });
});
