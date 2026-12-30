import { hash } from "@node-rs/argon2";

import type { PrismaClient } from "../../generated/prisma/client.js";
import { ANOTACOES_DE_TESTE } from "./anotacoes.js";

/** Acesso do usuário de teste. Só existe em banco local: o seed se recusa a rodar em outro lugar. */
export const USUARIO_DE_TESTE = {
  nome: "Pessoa de Teste",
  email: "teste@exemplo.com",
  senha: "senha-de-teste",
};

/** Id fixo por anotação: rodar de novo restaura as mesmas 25, sem duplicar. */
const idDaAnotacao = (indice: number) => `5eed0000-0000-7000-8000-${String(indice + 1).padStart(12, "0")}`;

/**
 * Cria ou restaura o usuário de teste e as anotações dele. Não toca em outras pessoas
 * nem nas anotações que alguém tenha criado à mão com esse usuário.
 */
export async function popular(prisma: PrismaClient): Promise<number> {
  const { nome, email, senha } = USUARIO_DE_TESTE;
  const dadosUsuario = { nome, senhaHash: await hash(senha), deletadoEm: null };

  await prisma.$transaction(async (tx) => {
    const { id: usuarioId } = await tx.usuario.upsert({
      where: { email },
      create: { email, ...dadosUsuario },
      update: dadosUsuario,
      select: { id: true },
    });
    for (const [indice, { criadoEm, descricao = "", concluida = false, titulo }] of ANOTACOES_DE_TESTE.entries()) {
      const id = idDaAnotacao(indice);
      const dados = { titulo, descricao, concluida, criadoEm: new Date(criadoEm), deletadoEm: null };
      await tx.anotacao.upsert({
        where: { id, usuarioId },
        create: { id, usuarioId, ...dados },
        update: dados,
      });
    }
  });
  return ANOTACOES_DE_TESTE.length;
}
