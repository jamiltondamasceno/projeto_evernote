import { randomBytes, randomUUID } from "node:crypto";

import { expect, type Page, test as base } from "@playwright/test";

/**
 * Cada teste chega com um IP próprio, como se viesse de um proxy: o limite de
 * tentativas da api continua ligado, mas um teste não gasta as tentativas de outro.
 */
export const test = base.extend({
  // O Playwright exige a desestruturação do primeiro argumento.
  extraHTTPHeaders: async ({}, usar) => {
    // O aleatório fica na rede (/64): é por ela que o limite da api agrupa endereços IPv6.
    const rede = randomBytes(4).toString("hex");
    await usar({ "x-forwarded-for": `2001:db8:${rede.slice(0, 4)}:${rede.slice(4)}::1` });
  },
});

export { expect };

export const SENHA = "senha-de-teste";

export const novoEmail = () => `pessoa-${randomUUID()}@exemplo.com`;

/** Campo visível com o rótulo: o Next mantém telas anteriores ocultas no documento. */
export const campo = (page: Page, rotulo: string) => page.getByLabel(rotulo).filter({ visible: true });

/** Cria uma conta pela tela e termina logado em /anotacoes. */
export async function cadastrar(page: Page, { nome = "Ana", email = novoEmail() } = {}): Promise<{ email: string }> {
  await page.goto("/cadastro");
  await campo(page, "Nome").fill(nome);
  await campo(page, "E-mail").fill(email);
  await campo(page, "Senha").fill(SENHA);
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page).toHaveURL("/anotacoes");
  return { email };
}
