import { expect, test } from "@playwright/test";

const TELAS = [
  { nome: "celular pequeno", viewport: { width: 320, height: 640 } },
  { nome: "celular", viewport: { width: 390, height: 844 } },
  { nome: "desktop", viewport: { width: 1440, height: 900 } },
];

for (const { nome, viewport } of TELAS) {
  test.describe(nome, () => {
    test.use({ viewport });

    test("carrega todas as imagens da pasta local, sem rolagem horizontal", async ({ page, baseURL }) => {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1, name: "Seu segundo cérebro" })).toBeVisible();

      const imagens = await page.locator("img").all();
      expect(imagens).toHaveLength(12);
      for (const imagem of imagens) {
        await imagem.scrollIntoViewIfNeeded();
        await expect(imagem).toHaveJSProperty("complete", true);
        await expect(imagem).not.toHaveJSProperty("naturalWidth", 0);
        const origem = await imagem.evaluate((elemento: HTMLImageElement) => elemento.currentSrc);
        expect(new URL(origem).origin).toBe(baseURL);
        expect(decodeURIComponent(origem)).toContain("/images/");
      }

      const temRolagemHorizontal = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(temRolagemHorizontal).toBe(false);
    });
  });
}

for (const [nome, destino] of [
  ["Entrar", "/entrar"],
  ["Cadastrar", "/cadastro"],
] as const) {
  test(`o botão ${nome} leva a ${destino}`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: nome, exact: true }).click();
    await expect(page).toHaveURL(destino);
  });
}
