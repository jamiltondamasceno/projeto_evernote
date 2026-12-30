import { randomBytes } from "node:crypto";
import { deflateSync, crc32 } from "node:zlib";

import type { Page } from "@playwright/test";

import { cadastrar, campo, expect, novoEmail, SENHA, test } from "./support/test";

const MB = 1024 * 1024;

/** PNG verdadeiro, de uma cor só. `enchimento` acrescenta bytes que o navegador ignora. */
function criarPng(largura = 400, altura = 300, enchimento = 0): Buffer {
  const bloco = (tipo: string, dados: Buffer) => {
    const corpo = Buffer.concat([Buffer.from(tipo), dados]);
    const tamanho = Buffer.alloc(4);
    tamanho.writeUInt32BE(dados.length);
    const soma = Buffer.alloc(4);
    soma.writeUInt32BE(crc32(corpo));
    return Buffer.concat([tamanho, corpo, soma]);
  };
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(largura, 0);
  cabecalho.writeUInt32BE(altura, 4);
  cabecalho.set([8, 2], 8);
  const linha = Buffer.concat([Buffer.from([0]), Buffer.alloc(largura * 3, Buffer.from([0, 168, 45]))]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco("IHDR", cabecalho),
    ...(enchimento ? [bloco("teSt", randomBytes(enchimento))] : []),
    bloco("IDAT", deflateSync(Buffer.concat(Array<Buffer>(altura).fill(linha)))),
    bloco("IEND", Buffer.alloc(0)),
  ]);
}
const png = (buffer = criarPng()) => ({ name: "férias.png", mimeType: "image/png", buffer });

const cards = (page: Page) => page.getByRole("main").getByRole("listitem");
const salvar = (page: Page) => page.getByRole("button", { name: "Salvar" }).click();
const isCarregada = (imagem: HTMLImageElement) => imagem.complete && imagem.naturalWidth > 0;

async function abrirFormulario(page: Page) {
  await page.getByRole("link", { name: "Nova anotação" }).first().click();
  await expect(page).toHaveURL("/anotacoes/nova");
  await expect(campo(page, "Título")).toBeVisible();
}

test("cria anotação sem e com imagem, e cada uma aparece no topo do painel", async ({ page }) => {
  await cadastrar(page);

  await abrirFormulario(page);
  await campo(page, "Título").fill("Lista de compras");
  await campo(page, "Descrição").fill("Leite\nPão");
  await campo(page, "Marcar como concluída").check();
  await salvar(page);
  await expect(page).toHaveURL("/anotacoes");
  await expect(page.getByText("Anotação criada")).toBeVisible();
  await expect(cards(page)).toHaveText([/Lista de compras.*Leite\s+Pão.*Concluída/s]);
  await expect(cards(page).getByRole("img")).toHaveCount(0);

  // O aviso aparece uma vez só.
  await page.reload();
  await expect(cards(page)).toHaveCount(1);
  await expect(page.getByText("Anotação criada")).toHaveCount(0);

  // O formulário abre em branco, sem o que foi salvo antes.
  await abrirFormulario(page);
  await expect(campo(page, "Título")).toHaveValue("");
  await expect(campo(page, "Marcar como concluída")).not.toBeChecked();
  await campo(page, "Título").fill("Férias");
  await campo(page, "Imagem").setInputFiles(png());
  await expect(page.getByRole("img", { name: "Prévia de férias.png" })).toBeVisible();
  await page.getByRole("button", { name: "Salvar" }).dblclick();

  await expect(page).toHaveURL("/anotacoes");
  await expect(page.getByText("Anotação criada")).toBeVisible();
  await expect(cards(page).getByRole("heading")).toHaveText(["Férias", "Lista de compras"]);
  const miniatura = cards(page).first().getByRole("img", { name: "Imagem da anotação Férias" });
  await expect.poll(() => miniatura.evaluate(isCarregada)).toBe(true);
});

test("a imagem só abre para a dona, e nunca pelo otimizador do Next", async ({ page, browser }) => {
  await cadastrar(page);
  await abrirFormulario(page);
  await campo(page, "Título").fill("Particular");
  await campo(page, "Imagem").setInputFiles(png());
  await salvar(page);
  const endereco = await cards(page).getByRole("img").getAttribute("src");
  expect(endereco).toMatch(/^\/anotacoes\/[0-9a-f-]+\/imagem$/);

  const daDona = await page.request.get(endereco!);
  expect(daDona.status()).toBe(200);
  expect(daDona.headers()).toMatchObject({
    "content-type": "image/png",
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  });
  expect((await daDona.body()).equals(criarPng())).toBe(true);
  const otimizada = await page.request.get(`/_next/image?url=${encodeURIComponent(endereco!)}&w=128&q=75`);
  expect(otimizada.status()).toBe(400);

  const outra = await browser.newPage();
  expect((await outra.request.get(endereco!)).status()).toBe(401);
  await cadastrar(outra, { nome: "Bia" });
  expect((await outra.request.get(endereco!)).status()).toBe(404);
  await outra.close();
});

test("arquivo grande demais ou de outro tipo mostra erro claro e mantém o que foi digitado", async ({ page }) => {
  await cadastrar(page);
  await abrirFormulario(page);
  await campo(page, "Título").fill("Férias");
  await campo(page, "Descrição").fill("Praia\nSerra");
  await campo(page, "Marcar como concluída").check();
  const erro = page.getByRole("main").getByRole("alert");

  // No navegador, antes de enviar.
  await campo(page, "Imagem").setInputFiles(png(criarPng(10, 10, 5 * MB)));
  await expect(erro).toHaveText("A imagem pode ter no máximo 5 MB");
  await salvar(page);
  await expect(erro).toHaveText("A imagem pode ter no máximo 5 MB");
  await expect(campo(page, "Imagem")).toBeFocused();

  // Na api: o nome e o tipo dizem PNG, mas o conteúdo não é uma imagem.
  await campo(page, "Imagem").setInputFiles(png(Buffer.from("<html>não é imagem</html>")));
  await expect(erro).toHaveCount(0);
  await salvar(page);
  await expect(erro).toHaveText("Envie uma imagem JPG, PNG ou WebP");
  await expect(page).toHaveURL("/anotacoes/nova");
  await expect(campo(page, "Título")).toHaveValue("Férias");
  await expect(campo(page, "Descrição")).toHaveValue("Praia\nSerra");
  await expect(campo(page, "Marcar como concluída")).toBeChecked();
  expect(await campo(page, "Imagem").evaluate((c: HTMLInputElement) => c.files?.[0]?.name)).toBe("férias.png");

  // Uma imagem quase no limite, com a descrição no tamanho máximo, passa por todos os limites de corpo.
  await campo(page, "Imagem").setInputFiles(png(criarPng(400, 300, 5 * MB - 10_000)));
  await campo(page, "Descrição").fill(`${"ç".repeat(99)}\n`.repeat(100));
  await salvar(page);
  await expect(page).toHaveURL("/anotacoes");
  await expect.poll(() => cards(page).getByRole("img").evaluate(isCarregada)).toBe(true);
});

test("remover a imagem antes de salvar cria a anotação sem ela", async ({ page }) => {
  await cadastrar(page);
  await abrirFormulario(page);
  await campo(page, "Título").fill("Sem foto");
  await campo(page, "Imagem").setInputFiles(png());
  await page.getByRole("button", { name: "Remover imagem" }).click();
  await expect(page.getByRole("img", { name: /Prévia/ })).toHaveCount(0);
  await salvar(page);
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).getByRole("img")).toHaveCount(0);
});

test("se a sessão acabar, salvar avisa e nada se perde", async ({ page, context }) => {
  await cadastrar(page);
  await abrirFormulario(page);
  await campo(page, "Título").fill("Texto importante");
  await context.clearCookies();
  await salvar(page);
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Sua sessão terminou");
  await expect(campo(page, "Título")).toHaveValue("Texto importante");
});

test("cancelar volta ao painel, e o rascunho não aparece para quem entrar depois", async ({ page }) => {
  await cadastrar(page);
  await abrirFormulario(page);
  await campo(page, "Título").fill("Rascunho da Ana");
  await page.getByRole("link", { name: "Cancelar" }).click();
  await expect(page).toHaveURL("/anotacoes");
  await expect(page.getByText("Anotação criada")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Crie sua primeira anotação" })).toBeVisible();

  await abrirFormulario(page);
  await campo(page, "Título").fill("Outro rascunho da Ana");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");
  await page.getByRole("link", { name: "Cadastre-se" }).click();
  await campo(page, "Nome").fill("Bia");
  await campo(page, "E-mail").fill(novoEmail());
  await campo(page, "Senha").fill(SENHA);
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page).toHaveURL("/anotacoes");
  await abrirFormulario(page);
  await expect(campo(page, "Título")).toHaveValue("");
});

test("a tela de nova anotação exige sessão", async ({ page }) => {
  await page.goto("/anotacoes/nova");
  await expect(page).toHaveURL("/entrar");
});

for (const { width, height } of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`o formulário e o card com miniatura cabem em ${width} px`, async ({ page }) => {
    const semRolagemHorizontal = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    await page.setViewportSize({ width, height });
    await cadastrar(page);
    await page.goto("/anotacoes/nova");
    await campo(page, "Título").fill("Roteiro da viagem de férias com a família");
    await campo(page, "Descrição").fill("Reservar o hotel, comprar as passagens e separar os documentos de todos.");
    await campo(page, "Imagem").setInputFiles(png(criarPng(1200, 700)));
    await expect(page.getByRole("img", { name: /Prévia/ })).toBeVisible();
    expect(await semRolagemHorizontal()).toBe(true);

    await salvar(page);
    await expect.poll(() => cards(page).getByRole("img").evaluate(isCarregada)).toBe(true);
    expect(await semRolagemHorizontal()).toBe(true);
  });
}
