import { expect, test } from "@playwright/test";

test("página inicial abre", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Projeto Evernote" })).toBeVisible();
});
