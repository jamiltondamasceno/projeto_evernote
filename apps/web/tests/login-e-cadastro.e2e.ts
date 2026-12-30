import type { Page } from "@playwright/test";

import { cadastrar, campo, expect, novoEmail, SENHA, test } from "./support/test";

async function enviarLogin(page: Page, email: string, senha: string) {
  await campo(page, "E-mail").fill(email);
  await campo(page, "Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
}

/** Nome da pessoa logada na barra lateral (o menu do celular tem outra cópia, oculta). */
const nomeNaBarra = (page: Page, nome: string) => page.getByRole("complementary").getByText(nome, { exact: true });

test("cadastra, sai e entra de novo", async ({ page, context }) => {
  const { email } = await cadastrar(page, { nome: "Ana Souza" });
  await expect(page.getByRole("heading", { name: "Anotações" })).toBeVisible();
  await expect(nomeNaBarra(page, "Ana Souza")).toBeVisible();

  // O token fica fora do alcance do JavaScript da página.
  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({ name: "sessao", httpOnly: true, secure: true, sameSite: "Lax" });
  expect(await page.evaluate(() => document.cookie)).toBe("");

  // A tela de cadastro fica oculta no documento: a senha não pode continuar nela. O React limpa
  // o formulário no fim da ação, que pode terminar um pouco depois de o painel aparecer.
  await expect
    .poll(() =>
      page.locator("input[name=senha]").evaluateAll((campos: HTMLInputElement[]) => campos.map((c) => c.value).join("")),
    )
    .toBe("");

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");
  expect(await context.cookies()).toEqual([]);

  await enviarLogin(page, email.toUpperCase(), SENHA);
  await expect(page).toHaveURL("/anotacoes");
  await expect(nomeNaBarra(page, "Ana Souza")).toBeVisible();
});

test("depois de sair, voltar no navegador não mostra a área logada", async ({ page }) => {
  await cadastrar(page, { nome: "Ana Souza" });
  await expect(nomeNaBarra(page, "Ana Souza")).toBeVisible();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");

  await page.goBack();

  await expect(page).toHaveURL("/entrar");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await expect(nomeNaBarra(page, "Ana Souza")).toBeHidden();
});

test("mostra os erros do cadastro nos campos, sem apagar o que foi digitado", async ({ page }) => {
  await page.goto("/cadastro");
  await campo(page, "E-mail").fill("ana@");
  await campo(page, "Senha").fill("1234567");
  await page.getByRole("button", { name: "Cadastrar" }).click();

  await expect(campo(page, "Nome")).toHaveAccessibleDescription("Informe seu nome");
  await expect(campo(page, "Nome")).toBeFocused();
  await expect(campo(page, "E-mail")).toHaveAccessibleDescription("Informe um e-mail válido");
  await expect(campo(page, "E-mail")).toHaveValue("ana@");
  await expect(campo(page, "Senha")).toHaveAccessibleDescription("A senha precisa ter 8 caracteres ou mais");
  await expect(campo(page, "Senha")).toHaveValue("");
});

test("recusa cadastro com e-mail já usado", async ({ page }) => {
  const { email } = await cadastrar(page);
  await page.getByRole("button", { name: "Sair" }).click();
  await page.getByRole("link", { name: "Cadastre-se" }).click();

  await campo(page, "Nome").fill("Outra pessoa");
  await campo(page, "E-mail").fill(email.toUpperCase());
  await campo(page, "Senha").fill(SENHA);
  await page.getByRole("button", { name: "Cadastrar" }).click();

  await expect(campo(page, "E-mail")).toHaveAccessibleDescription("Este e-mail já está cadastrado");
  await expect(page).toHaveURL("/cadastro");
});

test("login errado mostra a mesma mensagem para senha errada e e-mail inexistente", async ({ page }) => {
  const { email } = await cadastrar(page);
  await page.getByRole("button", { name: "Sair" }).click();
  const alerta = page.getByRole("main").getByRole("alert");

  await enviarLogin(page, email, "senha-errada");
  await expect(alerta).toHaveText("E-mail ou senha inválidos");

  await page.reload();
  await enviarLogin(page, novoEmail(), SENHA);
  await expect(alerta).toHaveText("E-mail ou senha inválidos");
});

test("o erro de um login não reaparece depois de entrar e sair", async ({ page }) => {
  const { email } = await cadastrar(page);
  await page.getByRole("button", { name: "Sair" }).click();
  await enviarLogin(page, email, "senha-errada");
  await expect(page.getByText("E-mail ou senha inválidos")).toBeVisible();
  await enviarLogin(page, email, SENHA);
  await expect(page).toHaveURL("/anotacoes");

  await page.getByRole("button", { name: "Sair" }).click();

  await expect(page).toHaveURL("/entrar");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await expect(page.getByText("E-mail ou senha inválidos")).toBeHidden();
  await expect(campo(page, "E-mail")).toHaveValue("");
});

test("bloqueia o login depois de muitas tentativas", async ({ page }) => {
  await page.goto("/entrar");
  const alerta = page.getByRole("main").getByRole("alert");
  await expect(async () => {
    await enviarLogin(page, novoEmail(), "senha-errada");
    await expect(alerta).toHaveText(/Muitas tentativas/, { timeout: 1_000 });
  }).toPass({ intervals: [0] });
});

test("sem sessão, /anotacoes leva a /entrar", async ({ page }) => {
  await page.goto("/anotacoes");
  await expect(page).toHaveURL("/entrar");
});

test("com sessão, /entrar e /cadastro levam a /anotacoes", async ({ page }) => {
  await cadastrar(page);
  for (const rota of ["/entrar", "/cadastro"]) {
    await page.goto(rota);
    await expect(page).toHaveURL("/anotacoes");
  }
});

test("token inválido no cookie conta como sem sessão, sem laço, e dá para entrar", async ({ page, context, baseURL }) => {
  const { email } = await cadastrar(page);
  await context.addCookies([{ name: "sessao", value: "token-invalido", url: baseURL!, httpOnly: true }]);

  await page.goto("/anotacoes");
  await expect(page).toHaveURL("/entrar");
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL("/entrar");

  await enviarLogin(page, email, SENHA);
  await expect(page).toHaveURL("/anotacoes");
});

for (const width of [320, 390]) {
  test(`as telas cabem em ${width} px, sem rolagem horizontal`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const temRolagemHorizontal = () =>
      page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

    for (const rota of ["/entrar", "/cadastro"]) {
      await page.goto(rota);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await temRolagemHorizontal()).toBe(false);
    }
    const nome = "N".repeat(100);
    await cadastrar(page, { nome });
    await expect(page.getByRole("heading", { name: "Crie sua primeira anotação" })).toBeVisible();
    expect(await temRolagemHorizontal()).toBe(false);
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await expect(page.getByRole("dialog").getByText(nome)).toBeVisible();
    expect(await temRolagemHorizontal()).toBe(false);
  });
}
