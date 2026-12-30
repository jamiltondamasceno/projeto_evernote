import { describe, expect, it } from "vitest";

import { lerAviso } from "../avisos";

describe("lerAviso", () => {
  it("troca o código pelo texto, em qualquer posição", () => {
    expect(lerAviso("aviso=anotacao-criada")).toBe("Anotação criada");
    expect(lerAviso("a=1; aviso=anotacao-criada; b=2")).toBe("Anotação criada");
  });

  it.each(["", "outro=1", "aviso=", "aviso=Ganhe%20um%20brinde", "aviso=constructor", "meuaviso=anotacao-criada"])(
    "não mostra nada para %j",
    (cookies) => {
      expect(lerAviso(cookies)).toBeNull();
    },
  );
});
