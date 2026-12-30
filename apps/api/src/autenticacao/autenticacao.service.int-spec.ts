import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { AppModule } from "../app.module.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CredenciaisInvalidasError } from "./autenticacao.errors.js";
import { AutenticacaoService } from "./autenticacao.service.js";

describe("AutenticacaoService (integração)", () => {
  let servico: AutenticacaoService;
  let prisma: PrismaService;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    servico = moduleRef.get(AutenticacaoService);
    prisma = moduleRef.get(PrismaService);
    close = () => moduleRef.close();
  });

  afterAll(async () => {
    await close();
  });

  it("e-mail inexistente custa tanto quanto senha errada", async () => {
    const email = `pessoa-${randomUUID()}@exemplo.com`;
    await servico.cadastrar({ nome: "Ana", email, senha: "12345678" });
    // O menor tempo de várias medidas descarta a oscilação da máquina.
    const medir = async (alvo: string) => {
      const tempos: number[] = [];
      for (let i = 0; i < 8; i++) {
        const inicio = performance.now();
        await expect(servico.entrar({ email: alvo, senha: "senha-errada" })).rejects.toThrow(CredenciaisInvalidasError);
        tempos.push(performance.now() - inicio);
      }
      return Math.min(...tempos);
    };

    const senhaErrada = await medir(email);
    const emailInexistente = await medir(`pessoa-${randomUUID()}@exemplo.com`);

    expect(emailInexistente).toBeGreaterThan(senhaErrada / 2);
    expect(emailInexistente).toBeLessThan(senhaErrada * 2);
  });

  it("o banco recusa e-mail com maiúsculas, mesmo fora do cadastro", async () => {
    const dados = { nome: "Ana", email: `Pessoa-${randomUUID()}@exemplo.com`, senhaHash: "x" };
    await expect(prisma.usuario.create({ data: dados })).rejects.toThrow(/Usuario_email_minusculo_check/);
  });
});
