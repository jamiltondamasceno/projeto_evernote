import { describe, expect, it } from "vitest";
import { z } from "zod";

import { RequestValidationError } from "../errors/common-errors.js";
import { createValidationPipe } from "./validation.pipe.js";

const schema = z.object({ quantity: z.number().int(), extra: z.string().optional() });

describe("pipe de validação", () => {
  const pipe = createValidationPipe();

  it("devolve o valor transformado pelo schema", async () => {
    await expect(pipe.transform({ quantity: 10, ignorado: true }, { type: "body", metatype: Object, schema })).resolves.toEqual({
      quantity: 10,
    });
  });

  it("lança RequestValidationError com o caminho do campo", async () => {
    const error = await pipe
      .transform({ quantity: 1.5 }, { type: "body", metatype: Object, schema })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RequestValidationError);
    expect((error as RequestValidationError).details?.[0]?.path).toBe("quantity");
  });
});
