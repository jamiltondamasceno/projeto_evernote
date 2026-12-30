import { randomUUID } from "node:crypto";

import type { Page } from "@playwright/test";

import { criarPng, isCarregada, png } from "./support/png";
import { PORTA_API } from "./support/portas";
import { cadastrar, campo, expect, test } from "./support/test";

const cards = (page: Page) => page.getByRole("main").getByRole("listitem");
/** Só o que está visível: o Next mantém telas anteriores ocultas no documento. */
const texto = (page: Page, conteudo: string | RegExp, opcoes?: { exact: boolean }) =>
  page.getByRole("main").getByText(conteudo, opcoes).filter({ visible: true });
const caixa = (page: Page, titulo: string) => page.getByRole("checkbox", { name: `Concluída: ${titulo}` });
const botao = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialogo = (page: Page) => page.getByRole("dialog", { name: "Excluir anotação?" });
const titulo = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const pagina404 = (page: Page) => titulo(page, "Anotação não encontrada");
const larguraDaImagem = (page: Page, name: string) =>
  page.getByRole("main").getByRole("img", { name }).evaluate((imagem: HTMLImageElement) => imagem.naturalWidth);

/** Chama a api como a pessoa logada: prepara dados ou faz o papel de outra aba. */
async function chamarApi(page: Page, metodo: "POST" | "DELETE", rota: string, multipart?: Record<string, string>) {
  const sessao = (await page.context().cookies()).find(({ name }) => name === "sessao");
  const resposta = await page.request.fetch(`http://localhost:${PORTA_API}${rota}`, {
    method: metodo,
    multipart,
    headers: { authorization: `Bearer ${sessao?.value}` },
  });
  expect(resposta.ok()).toBe(true);
  return resposta;
}
const criar = async (page: Page, dados: Record<string, string>): Promise<string> =>
  (await (await chamarApi(page, "POST", "/anotacoes", dados)).json()).id;

test("cria, edita, conclui, reabre e exclui uma anotação", async ({ page }) => {
  await cadastrar(page);

  // Criar.
  await page.getByRole("link", { name: "Nova anotação" }).first().click();
  await expect(page).toHaveURL("/anotacoes/nova");
  await campo(page, "Título").fill("Férias");
  await campo(page, "Descrição").fill("Praia\nSerra");
  await campo(page, "Imagem").setInputFiles(png(criarPng(400, 300)));
  await botao(page, "Salvar").click();
  await expect(texto(page, "Anotação criada")).toBeVisible();

  // Ver: qualquer ponto do card abre a anotação, e não só o título.
  await cards(page).click();
  await expect(titulo(page, "Férias")).toBeVisible();
  await expect(page).toHaveURL(/\/anotacoes\/[0-9a-f-]{36}$/);
  const endereco = page.url();
  await expect(texto(page, "Praia\nSerra", { exact: true })).toHaveCSS("white-space", "pre-wrap");
  await expect(texto(page, /^Criada em \d{2}\/\d{2}\/\d{4} às \d{2}:\d{2}$/)).toBeVisible();
  await expect(texto(page, /^Última edição em \d{2}\/\d{2}\/\d{4} às \d{2}:\d{2}$/)).toBeVisible();
  await expect.poll(() => larguraDaImagem(page, "Imagem da anotação Férias")).toBe(400);

  // Editar, trocando a imagem: a nova aparece em todas as telas.
  await page.getByRole("link", { name: "Editar" }).click();
  await expect(page).toHaveURL(`${endereco}/editar`);
  await expect(campo(page, "Título")).toHaveValue("Férias");
  await expect(campo(page, "Descrição")).toHaveValue("Praia\nSerra");
  await expect.poll(() => larguraDaImagem(page, "Imagem atual")).toBe(400);
  await campo(page, "Título").fill("Férias de julho");
  await campo(page, "Imagem").setInputFiles(png(criarPng(200, 100)));
  await botao(page, "Salvar").dblclick();
  await expect(page).toHaveURL(endereco);
  await expect(texto(page, "Alterações salvas")).toBeVisible();
  await expect(titulo(page, "Férias de julho")).toBeVisible();
  await expect.poll(() => larguraDaImagem(page, "Imagem da anotação Férias de julho")).toBe(200);
  await page.getByRole("link", { name: "Voltar às anotações" }).click();
  await expect.poll(() => larguraDaImagem(page, "Imagem da anotação Férias de julho")).toBe(200);
  await cards(page).getByRole("link", { name: "Férias de julho" }).click();

  // Concluir e reabrir.
  await botao(page, "Concluir").click();
  await expect(texto(page, "Anotação concluída")).toBeVisible();
  await expect(titulo(page, "Férias de julho")).toHaveCSS("text-decoration-line", "line-through");
  await expect(texto(page, "Concluída", { exact: true })).toBeVisible();
  await botao(page, "Reabrir").click();
  await expect(texto(page, "Anotação reaberta")).toBeVisible();
  await expect(titulo(page, "Férias de julho")).not.toHaveCSS("text-decoration-line", "line-through");

  // Excluir: some do painel, e o botão voltar não a mostra de novo.
  await botao(page, "Excluir").click();
  await expect(dialogo(page)).toContainText("Férias de julho");
  await botao(page, "Excluir anotação").dblclick();
  await expect(page).toHaveURL("/anotacoes");
  await expect(texto(page, "Anotação excluída")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Crie sua primeira anotação" })).toBeVisible();
  for (let vez = 1; vez <= 3; vez++) {
    await page.goBack();
    await expect(page.getByRole("heading", { name: /primeira anotação|não encontrada|Nova anotação/ })).toBeVisible();
    await expect(texto(page, "Férias de julho")).toHaveCount(0);
  }
  await page.goto(endereco);
  await expect(pagina404(page)).toBeVisible();
});

test("remover a imagem na edição a tira da anotação e do card", async ({ page }) => {
  await cadastrar(page);
  await page.goto("/anotacoes/nova");
  await campo(page, "Título").fill("Com foto");
  await campo(page, "Imagem").setInputFiles(png());
  await botao(page, "Salvar").click();
  await expect.poll(() => cards(page).getByRole("img").evaluate(isCarregada)).toBe(true);

  await cards(page).getByRole("link").click();
  await page.getByRole("link", { name: "Editar" }).click();
  await botao(page, "Remover imagem").click();
  await botao(page, "Salvar").click();

  await expect(texto(page, "Alterações salvas")).toBeVisible();
  await expect(titulo(page, "Com foto")).toBeVisible();
  await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
  await page.getByRole("link", { name: "Voltar às anotações" }).click();
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).getByRole("img")).toHaveCount(0);
});

test("inexistente, excluída, de outra pessoa ou id inválido mostram a mesma página 404", async ({ page, browser }) => {
  const outra = await browser.newPage();
  await cadastrar(outra, { nome: "Bia" });
  const daOutra = await criar(outra, { titulo: "Segredo da Bia" });
  await cadastrar(page);
  const excluida = await criar(page, { titulo: "Já excluída" });
  await chamarApi(page, "DELETE", `/anotacoes/${excluida}`);

  for (const id of [daOutra, excluida, randomUUID(), "abc"]) {
    for (const rota of [`/anotacoes/${id}`, `/anotacoes/${id}/editar`]) {
      await page.goto(rota);
      await expect(pagina404(page)).toBeVisible();
      await expect(texto(page, /Segredo da Bia|Já excluída/)).toHaveCount(0);
      await expect(page.getByRole("textbox")).toHaveCount(0);
    }
  }
  await page.getByRole("link", { name: "Ver minhas anotações" }).click();
  await expect(page).toHaveURL("/anotacoes");

  // A anotação da outra pessoa continua intacta.
  await outra.goto(`/anotacoes/${daOutra}`);
  await expect(titulo(outra, "Segredo da Bia")).toBeVisible();
  await outra.close();
});

test("concluir no card mantém as páginas carregadas, a rolagem e o foco", async ({ page }) => {
  await cadastrar(page);
  for (let i = 25; i >= 1; i--) await criar(page, { titulo: `Nota ${i}` });
  await page.goto("/anotacoes");
  await botao(page, "Carregar mais").click();
  await expect(cards(page)).toHaveCount(25);
  await caixa(page, "Nota 23").scrollIntoViewIfNeeded();
  const rolagem = await page.evaluate(() => scrollY);
  expect(rolagem).toBeGreaterThan(0);

  await caixa(page, "Nota 23").press("Space");

  await expect(texto(page, "Anotação concluída")).toBeVisible();
  await expect(caixa(page, "Nota 23")).toBeChecked();
  await expect(caixa(page, "Nota 23")).toBeFocused();
  await expect(page.getByRole("link", { name: "Nota 23" })).toHaveCSS("text-decoration-line", "line-through");
  await expect(cards(page).nth(22)).toContainText("Concluída");
  await expect(cards(page)).toHaveCount(25);
  expect(await page.evaluate(() => scrollY)).toBe(rolagem);
  await expect(page).toHaveURL("/anotacoes");

  // Foi mesmo salvo, e reabrir também funciona pelo card.
  await page.reload();
  await botao(page, "Carregar mais").click();
  await expect(caixa(page, "Nota 23")).toBeChecked();
  await caixa(page, "Nota 23").uncheck();
  await expect(texto(page, "Anotação reaberta")).toBeVisible();
  await expect(cards(page).nth(22)).not.toContainText("Concluída");
});

test("o painel e a tela da anotação mostram a mesma situação ao voltar e avançar", async ({ page }) => {
  await cadastrar(page);
  await criar(page, { titulo: "Compras" });
  await page.goto("/anotacoes");
  await cards(page).getByRole("link").click();
  await botao(page, "Concluir").click();
  await expect(botao(page, "Reabrir")).toBeVisible();

  await page.goBack();
  await expect(caixa(page, "Compras")).toBeChecked();
  await caixa(page, "Compras").uncheck();
  await expect(texto(page, "Anotação reaberta")).toBeVisible();

  await page.goForward();
  await expect(botao(page, "Concluir")).toBeVisible();
});

test("anotação excluída em outra aba: cada ação explica o erro, sem perder o texto nem o diálogo", async ({ page }) => {
  await cadastrar(page);
  const id = await criar(page, { titulo: "Compras" });
  const mensagem = "Esta anotação não foi encontrada. Ela pode ter sido excluída.";
  const erro = page.getByRole("main").getByRole("alert");
  await page.goto("/anotacoes");
  await expect(cards(page)).toHaveCount(1);
  await cards(page).getByRole("link").click();
  await page.getByRole("link", { name: "Editar" }).click();
  await campo(page, "Título").fill("Compras da semana");
  await chamarApi(page, "DELETE", `/anotacoes/${id}`);

  await botao(page, "Salvar").click();
  await expect(erro).toHaveText(mensagem);
  await expect(campo(page, "Título")).toHaveValue("Compras da semana");

  await page.goBack();
  await expect(pagina404(page)).toBeVisible();
});

test("falha ao concluir no card desfaz a marca e avisa; ao excluir, o diálogo continua aberto", async ({ page }) => {
  await cadastrar(page);
  const doCard = await criar(page, { titulo: "Do card" });
  const daTela = await criar(page, { titulo: "Da tela" });
  await page.goto("/anotacoes");
  await expect(cards(page)).toHaveCount(2);
  await chamarApi(page, "DELETE", `/anotacoes/${doCard}`);

  await caixa(page, "Do card").click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Esta anotação não foi encontrada");
  await expect(caixa(page, "Do card")).not.toBeChecked();
  await expect(cards(page)).toHaveCount(2);

  await cards(page).getByRole("link", { name: "Da tela" }).click();
  await botao(page, "Excluir").click();
  await chamarApi(page, "DELETE", `/anotacoes/${daTela}`);
  await botao(page, "Excluir anotação").click();
  await expect(dialogo(page).getByRole("alert")).toContainText("Esta anotação não foi encontrada");
  await expect(botao(page, "Excluir anotação")).toBeVisible();
});

test("o diálogo de excluir funciona pelo teclado, e cancelar não exclui", async ({ page }) => {
  await cadastrar(page);
  const id = await criar(page, { titulo: "Compras" });
  await page.goto(`/anotacoes/${id}`);

  for (const fechar of ["Escape", "Enter"]) {
    await botao(page, "Excluir").press("Enter");
    await expect(dialogo(page)).toBeVisible();
    // Enter logo ao abrir cancela: o foco começa na opção segura.
    await expect(botao(page, "Cancelar")).toBeFocused();
    await page.keyboard.press(fechar);
    await expect(dialogo(page)).toBeHidden();
    await expect(botao(page, "Excluir")).toBeFocused();
  }
  await page.reload();
  await expect(titulo(page, "Compras")).toBeVisible();
});

test("sem sessão, ver e editar levam a /entrar, e excluir também", async ({ page, context }) => {
  await cadastrar(page);
  const id = await criar(page, { titulo: "Compras" });
  await page.goto(`/anotacoes/${id}`);
  await botao(page, "Excluir").click();
  await context.clearCookies();
  await botao(page, "Excluir anotação").click();
  await expect(page).toHaveURL("/entrar");
  // O diálogo da tela anterior não bloqueia esta.
  await campo(page, "E-mail").fill("ana@exemplo.com");

  for (const rota of [`/anotacoes/${id}`, `/anotacoes/${id}/editar`]) {
    await page.goto(rota);
    await expect(page).toHaveURL("/entrar");
  }
});

for (const { width, height } of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`anotação, edição, diálogo e 404 cabem em ${width} px`, async ({ page }) => {
    const verificarLargura = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      ).toBe(true);
    await page.setViewportSize({ width, height });
    await cadastrar(page);
    await page.goto("/anotacoes/nova");
    await campo(page, "Título").fill(`Roteiro da viagem de férias ${"x".repeat(80)}`);
    await campo(page, "Descrição").fill(`Reservar o hotel\n\nhttps://exemplo.com/${"caminho".repeat(20)}`);
    await campo(page, "Marcar como concluída").check();
    await campo(page, "Imagem").setInputFiles(png(criarPng(1600, 900)));
    await botao(page, "Salvar").click();
    await expect(cards(page)).toHaveCount(1);
    await verificarLargura();

    await cards(page).getByRole("link").click();
    await expect.poll(() => larguraDaImagem(page, "Imagem da anotação")).toBe(1600);
    await verificarLargura();
    await botao(page, "Excluir").click();
    await expect(dialogo(page)).toBeInViewport({ ratio: 1 });
    await botao(page, "Cancelar").click();

    await page.getByRole("link", { name: "Editar" }).click();
    await expect.poll(() => larguraDaImagem(page, "Imagem atual")).toBe(1600);
    await verificarLargura();

    await page.goto("/anotacoes/abc");
    await expect(pagina404(page)).toBeVisible();
    await verificarLargura();
  });
}
