import type { Page } from "@playwright/test";

import { chamarApi, criar } from "./support/api";
import { cadastrar, campo, expect, test } from "./support/test";

const ROTULO = "Buscar nas anotações";
const cards = (page: Page) => page.getByRole("main").getByRole("listitem");
const titulos = (page: Page) => cards(page).getByRole("heading");
const opcao = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Filtrar por situação" }).getByRole("link", { name });
const caixa = (page: Page, titulo: string) => page.getByRole("checkbox", { name: `Concluída: ${titulo}`, exact: true });
const total = (page: Page, texto: string) => page.getByText(texto, { exact: true }).filter({ visible: true });
const nenhuma = (page: Page) => page.getByRole("heading", { name: "Nenhuma anotação encontrada" });
// O Playwright ainda não conhece o papel "mark".
const destaques = (page: Page) => cards(page).locator("mark");

/** Conta nova com quatro anotações, já no painel. */
async function prepararPainel(page: Page) {
  await cadastrar(page);
  await criar(page, { titulo: "Compras", descricao: `${"Item da lista. ".repeat(60)}Levar à reunião de sexta.` });
  await criar(page, { titulo: "Pão e café", concluida: "true" });
  await criar(page, { titulo: "Reunião com a escola", concluida: "true" });
  await criar(page, { titulo: "REUNIÃO de equipe" });
  await page.goto("/anotacoes");
  await expect(cards(page)).toHaveCount(4);
}

test("busca e filtro funcionam sozinhos e juntos, com destaque, e recarregar mantém o resultado", async ({ page }) => {
  await prepararPainel(page);

  // Digitar já busca, no título e na descrição, sem diferenciar acentos nem maiúsculas.
  await campo(page, ROTULO).pressSequentially("reuniao");
  await expect(titulos(page)).toHaveText(["REUNIÃO de equipe", "Reunião com a escola", "Compras"]);
  await expect(total(page, "3 anotações")).toBeVisible();
  await expect(destaques(page)).toHaveText(["REUNIÃO", "Reunião", "reunião"]);
  await expect(cards(page).last()).toContainText("Levar à reunião de sexta.");
  await expect(destaques(page).last()).toBeInViewport();
  await expect(page).toHaveURL("/anotacoes?busca=reuniao");
  await expect(page.getByRole("status").filter({ hasText: "Resultado: 3 anotações" })).toBeAttached();

  // Filtro pelo teclado, mantendo a busca.
  await opcao(page, "Ativas").press("Enter");
  await expect(titulos(page)).toHaveText(["REUNIÃO de equipe", "Compras"]);
  await expect(opcao(page, "Ativas")).toHaveAttribute("aria-current", "true");
  await expect(opcao(page, "Ativas")).toBeFocused();
  await expect(page).toHaveURL("/anotacoes?busca=reuniao&situacao=ativas");

  await page.reload();
  await expect(titulos(page)).toHaveText(["REUNIÃO de equipe", "Compras"]);
  await expect(campo(page, ROTULO)).toHaveValue("reuniao");
  await expect(opcao(page, "Ativas")).toHaveAttribute("aria-current", "true");

  // Limpar a busca mantém o filtro; "Todas" sai do endereço.
  await page.getByRole("button", { name: "Limpar busca" }).click();
  await expect(titulos(page)).toHaveText(["REUNIÃO de equipe", "Compras"]);
  await expect(page).toHaveURL("/anotacoes?situacao=ativas");
  await expect(campo(page, ROTULO)).toBeFocused();
  await expect(page.getByRole("button", { name: "Limpar busca" })).toBeHidden();
  await opcao(page, "Concluídas").click();
  await expect(titulos(page)).toHaveText(["Reunião com a escola", "Pão e café"]);
  await opcao(page, "Todas").click();
  await expect(cards(page)).toHaveCount(4);
  await expect(page).toHaveURL("/anotacoes");

  // Voltar atualiza a lista e o filtro.
  await page.goBack();
  await expect(titulos(page)).toHaveText(["Reunião com a escola", "Pão e café"]);
  await expect(opcao(page, "Concluídas")).toHaveAttribute("aria-current", "true");
});

test("digitar rápido não perde letras, cursor nem foco, e não enche o histórico", async ({ page }) => {
  await prepararPainel(page);
  await page.goto("/anotacoes/nova");
  await page.getByRole("link", { name: "Anotações", exact: true }).first().click();
  await expect(cards(page)).toHaveCount(4);
  const entradas = await page.evaluate(() => history.length);

  // Pausas perto dos 300 ms: buscas chegam no meio da digitação.
  await campo(page, ROTULO).pressSequentially("reuniao com", { delay: 310 });
  await expect(campo(page, ROTULO)).toHaveValue("reuniao com");
  await expect(titulos(page)).toHaveText(["Reunião com a escola"]);
  await expect(campo(page, ROTULO)).toBeFocused();

  // Corrigir no começo do texto: o cursor fica onde estava, mesmo com o resultado chegando.
  await campo(page, ROTULO).press("Home");
  await campo(page, ROTULO).press("x");
  await expect(nenhuma(page)).toBeVisible();
  await campo(page, ROTULO).press("Backspace");
  await expect(cards(page)).toHaveCount(1);
  await page.keyboard.type("a ");
  await expect(campo(page, ROTULO)).toHaveValue("a reuniao com");
  await expect(nenhuma(page)).toBeVisible();

  expect(await page.evaluate(() => history.length)).toBe(entradas);
  await page.goBack();
  await expect(page).toHaveURL("/anotacoes/nova");
});

test("sair da tela no meio da digitação não traz a pessoa de volta", async ({ page }) => {
  await prepararPainel(page);
  await campo(page, ROTULO).pressSequentially("reu");
  await cards(page).getByRole("link", { name: "Pão e café" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Pão e café" })).toBeVisible();
  // Prazo maior que a espera da busca.
  await page.evaluate(() => new Promise((pronto) => setTimeout(pronto, 600)));
  await expect(page).toHaveURL(/\/anotacoes\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: "Pão e café" })).toBeVisible();
});

test("o painel mantém busca, filtro e páginas ao voltar da anotação", async ({ page }) => {
  await cadastrar(page);
  for (let i = 25; i >= 1; i--) await criar(page, { titulo: `Nota ${i}`, descricao: "Reunião" });
  await page.goto("/anotacoes?busca=reuniao&situacao=ativas");
  await page.getByRole("button", { name: "Carregar mais" }).click();
  await expect(cards(page)).toHaveCount(25);

  await cards(page).getByRole("link", { name: "Nota 23" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nota 23" })).toBeVisible();
  await page.goBack();

  await expect(page).toHaveURL("/anotacoes?busca=reuniao&situacao=ativas");
  await expect(campo(page, ROTULO)).toHaveValue("reuniao");
  await expect(opcao(page, "Ativas")).toHaveAttribute("aria-current", "true");
  await expect(cards(page)).toHaveCount(25);
});

test("com Ativas, a anotação concluída sai da lista, e as próximas não são puladas", async ({ page }) => {
  await cadastrar(page);
  for (let i = 23; i >= 1; i--) await criar(page, { titulo: `Nota ${i}` });
  await page.goto("/anotacoes?situacao=ativas");
  await expect(cards(page)).toHaveCount(20);

  await caixa(page, "Nota 2").press("Space");
  await expect(total(page, "22 anotações")).toBeVisible();
  await expect(caixa(page, "Nota 2")).toHaveCount(0);
  await expect(cards(page).nth(1)).toBeFocused();
  await expect(cards(page).nth(1)).toContainText("Nota 3");
  await caixa(page, "Nota 1").click();
  await expect(total(page, "21 anotações")).toBeVisible();

  await page.getByRole("button", { name: "Carregar mais" }).click();
  const esperados = Array.from({ length: 21 }, (_, i) => `Nota ${i + 3}`);
  await expect(titulos(page)).toHaveText(esperados);
  await expect(page.getByRole("button", { name: "Carregar mais" })).toBeHidden();

  // Em Concluídas, reabrir também tira; voltar ao filtro anterior mostra a situação de agora.
  await opcao(page, "Concluídas").click();
  await expect(titulos(page)).toHaveText(["Nota 1", "Nota 2"]);
  await caixa(page, "Nota 1").click();
  await expect(titulos(page)).toHaveText(["Nota 2"]);
  await page.goBack();
  await expect(total(page, "22 anotações")).toBeVisible();
  await expect(titulos(page).first()).toHaveText("Nota 1");
  await expect(caixa(page, "Nota 2")).toHaveCount(0);
});

test("se a conclusão falhar, a anotação continua em Ativas", async ({ page }) => {
  await cadastrar(page);
  const id = await criar(page, { titulo: "Compras" });
  await page.goto("/anotacoes?situacao=ativas");
  await expect(cards(page)).toHaveCount(1);
  await chamarApi(page, "DELETE", `/anotacoes/${id}`);
  await caixa(page, "Compras").click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Esta anotação não foi encontrada");
  await expect(caixa(page, "Compras")).not.toBeChecked();
  await expect(total(page, "1 anotação")).toBeVisible();
});

test("se a sessão acabar, concluir no card leva a /entrar", async ({ page, context }) => {
  await prepararPainel(page);
  await context.clearCookies();
  await caixa(page, "Compras").click();
  await expect(page).toHaveURL("/entrar");
});

test("sem resultado, Limpar filtros mostra tudo e esvazia o campo", async ({ page }) => {
  await prepararPainel(page);
  await opcao(page, "Concluídas").click();
  await campo(page, ROTULO).fill("jabuticaba");
  await expect(nenhuma(page)).toBeVisible();
  await expect(page.getByText("Nenhuma anotação concluída contém “jabuticaba”")).toBeVisible();

  await page.getByRole("link", { name: "Limpar filtros" }).click();

  await expect(cards(page)).toHaveCount(4);
  await expect(campo(page, ROTULO)).toHaveValue("");
  await expect(opcao(page, "Todas")).toHaveAttribute("aria-current", "true");
  await expect(page).toHaveURL("/anotacoes");
});

test("situação inválida ou repetida no endereço é explicada, e o filtro continua funcionando", async ({ page }) => {
  await prepararPainel(page);
  for (const consulta of ["situacao=arquivadas", "situacao=ativas&situacao=todas"]) {
    const resposta = await page.goto(`/anotacoes?${consulta}&busca=pao`);
    expect(resposta?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Filtro inválido" })).toBeVisible();
    await expect(campo(page, ROTULO)).toHaveValue("pao");
    await opcao(page, "Todas").click();
    await expect(titulos(page)).toHaveText(["Pão e café"]);
    await expect(page).toHaveURL("/anotacoes?busca=pao");
  }
});

test("antes de a página terminar de carregar, o formulário já envia a busca e o filtro", async ({ browser, baseURL, page }) => {
  await prepararPainel(page);
  const contexto = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
    storageState: await page.context().storageState(),
  });
  const semScript = await contexto.newPage();
  await semScript.goto("/anotacoes?situacao=concluidas");
  // Sem JavaScript, o que o servidor envia depois fica oculto: o segundo formulário é o final.
  const formularioFinal = semScript.getByRole("search", { includeHidden: true }).last();
  expect(await formularioFinal.evaluate((f: HTMLFormElement) => Object.fromEntries(new FormData(f)))).toEqual({
    busca: "",
    situacao: "concluidas",
  });

  await campo(semScript, ROTULO).fill("pao");
  await campo(semScript, ROTULO).press("Enter");
  await expect(semScript).toHaveURL("/anotacoes?busca=pao");
  await contexto.close();
});

for (const { width, height } of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`busca, filtro e destaque cabem em ${width} px`, async ({ page }) => {
    const verificarLargura = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      ).toBe(true);
    await page.setViewportSize({ width, height });
    await prepararPainel(page);
    await campo(page, ROTULO).fill("reuniao");
    await expect(destaques(page)).toHaveCount(3);
    await verificarLargura();
    await campo(page, ROTULO).fill("x".repeat(120));
    await expect(nenhuma(page)).toBeVisible();
    await verificarLargura();
  });
}
