import { expect, type Page } from "@playwright/test";

import { PORTA_API } from "./portas";

/** Chama a api como a pessoa logada: prepara dados ou faz o papel de outra aba. */
export async function chamarApi(page: Page, metodo: "POST" | "DELETE", rota: string, multipart?: Record<string, string>) {
  const sessao = (await page.context().cookies()).find(({ name }) => name === "sessao");
  const resposta = await page.request.fetch(`http://localhost:${PORTA_API}${rota}`, {
    method: metodo,
    multipart,
    headers: { authorization: `Bearer ${sessao?.value}` },
  });
  expect(resposta.ok()).toBe(true);
  return resposta;
}

/** Cria uma anotação e devolve o id. */
export const criar = async (page: Page, dados: Record<string, string>): Promise<string> =>
  (await (await chamarApi(page, "POST", "/anotacoes", dados)).json()).id;
