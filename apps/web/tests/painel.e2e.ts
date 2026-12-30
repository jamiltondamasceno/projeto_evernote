import type { Page } from "@playwright/test";

import { cadastrar, campo, expect, novoEmail, SENHA, test } from "./support/test";

// Usuário e anotações do seed (packages/database/prisma/seed), que o `pnpm test:e2e`
// roda no banco de teste. Estes testes só leem: nunca mude os dados dessa pessoa aqui.
const USUARIO_DO_SEED = { email: "teste@exemplo.com", senha: "senha-de-teste" };

async function entrarComSeed(page: Page) {
  await page.goto("/entrar");
  await campo(page, "E-mail").fill(USUARIO_DO_SEED.email);
  await campo(page, "Senha").fill(USUARIO_DO_SEED.senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/anotacoes");
  await expect(page.getByText("25 anotações", { exact: true })).toBeVisible();
}
const cards = (page: Page) => page.getByRole("main").getByRole("listitem");
const buscar = async (page: Page, texto: string) => {
  await campo(page, "Buscar nas anotações").fill(texto);
  await campo(page, "Buscar nas anotações").press("Enter");
};

test("lista as anotações do seed, da mais recente para a mais antiga, e carrega o resto", async ({ page }) => {
  await entrarComSeed(page);
  await expect(cards(page)).toHaveCount(20);
  await expect(cards(page).first()).toContainText("Reunião de planejamento do trimestre");
  await expect(cards(page).first()).toContainText("28/12/2026");
  await expect(cards(page).filter({ hasText: "Pagar a conta de luz" })).toContainText("Concluída");

  await page.getByRole("button", { name: "Carregar mais" }).click();

  await expect(cards(page)).toHaveCount(25);
  await expect(cards(page).last()).toContainText("Primeira anotação");
  await expect(cards(page).nth(20)).toBeFocused();
  await expect(page.getByRole("button", { name: "Carregar mais" })).toBeHidden();
  const titulos = await cards(page).getByRole("heading").allTextContents();
  expect(new Set(titulos).size).toBe(25);
});

test("busca sem diferenciar maiúsculas, e a busca fica no endereço", async ({ page }) => {
  await entrarComSeed(page);

  await buscar(page, "REUNIÃO");
  await expect(page.getByText("3 anotações", { exact: true })).toBeVisible();
  await expect(cards(page)).toHaveCount(3);
  await page.reload();
  await expect(cards(page)).toHaveCount(3);
  await expect(campo(page, "Buscar nas anotações")).toHaveValue("REUNIÃO");

  // Curingas do banco valem como texto comum.
  await buscar(page, "%");
  await expect(cards(page)).toHaveText([/Desconto de 50% na livraria/]);

  await buscar(page, "não existe");
  await expect(page.getByRole("heading", { name: "Nenhuma anotação encontrada" })).toBeVisible();
  await page.getByRole("link", { name: "Limpar filtros" }).click();
  await expect(cards(page)).toHaveCount(20);
  await expect(campo(page, "Buscar nas anotações")).toHaveValue("");

  await page.goBack();
  await expect(page.getByRole("heading", { name: "Nenhuma anotação encontrada" })).toBeVisible();
  await expect(campo(page, "Buscar nas anotações")).toHaveValue("não existe");
});

test("quem acabou de se cadastrar vê o painel vazio, sem as anotações dos outros", async ({ page }) => {
  await cadastrar(page);
  await expect(page.getByRole("heading", { name: "Crie sua primeira anotação" })).toBeVisible();
  await expect(cards(page)).toHaveCount(0);

  await buscar(page, "reunião");
  await expect(page.getByRole("heading", { name: "Nenhuma anotação encontrada" })).toBeVisible();
});

test("o painel não mostra a lista de quem usou o navegador antes", async ({ page }) => {
  await entrarComSeed(page);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");

  await page.getByRole("link", { name: "Cadastre-se" }).click();
  await expect(page).toHaveURL("/cadastro");
  await campo(page, "Nome").fill("Bia");
  await campo(page, "E-mail").fill(novoEmail());
  await campo(page, "Senha").fill(SENHA);
  await page.getByRole("button", { name: "Cadastrar" }).click();

  await expect(page.getByRole("heading", { name: "Crie sua primeira anotação" })).toBeVisible();
  await expect(page.getByText("Reunião de planejamento do trimestre")).toBeHidden();
});

test("busca inválida no endereço é explicada na tela", async ({ page }) => {
  await cadastrar(page);
  await page.goto(`/anotacoes?busca=${"a".repeat(121)}`);
  await expect(page.getByText("A busca pode ter no máximo 120 caracteres")).toBeVisible();
});

test("se a sessão acabar, carregar mais leva a /entrar", async ({ page, context }) => {
  await entrarComSeed(page);
  await context.clearCookies();
  await page.getByRole("button", { name: "Carregar mais" }).click();
  await expect(page).toHaveURL("/entrar");
});

test("no celular, o menu recolhido funciona pelo teclado", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await cadastrar(page, { nome: "Ana Souza" });
  const abrir = page.getByRole("button", { name: "Abrir menu", includeHidden: true });
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(page.getByRole("button", { name: "Sair" })).toBeHidden();

  // Abre, mantém o foco dentro do menu e fecha com Esc, devolvendo o foco.
  await abrir.press("Enter");
  await expect(menu).toBeVisible();
  await expect(abrir).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Fechar menu" })).toBeFocused();
  await expect(menu.getByText("Ana Souza")).toBeVisible();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    // Entre a última e a primeira opção, o navegador pode passar pela própria janela (body).
    const isForaDoMenu = await page.evaluate(
      () => document.activeElement !== document.body && !document.activeElement?.closest("dialog"),
    );
    expect(isForaDoMenu).toBe(false);
  }
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(abrir).toHaveAttribute("aria-expanded", "false");
  await expect(abrir).toBeFocused();

  // Depois de navegar pelo menu, a tela continua utilizável.
  await abrir.press("Enter");
  await expect(menu.getByRole("link", { name: "Nova anotação" })).toHaveAttribute("href", "/anotacoes/nova");
  await menu.getByRole("link", { name: "Anotações" }).click();
  await expect(menu).toBeHidden();
  await abrir.click();
  await menu.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");
  await campo(page, "E-mail").fill("ana@exemplo.com");
});

for (const { width, height } of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test(`o painel cabe em ${width} px, sem rolagem horizontal`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await entrarComSeed(page);
    const temRolagemHorizontal = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(temRolagemHorizontal).toBe(false);
  });
}
