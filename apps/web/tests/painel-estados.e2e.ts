import { ApiSimulada, paginaDe } from "./support/api-simulada";
import { PORTA_WEB_API_SIMULADA } from "./support/portas";
import { campo, expect, test } from "./support/test";

const URL_WEB = `http://localhost:${PORTA_WEB_API_SIMULADA}`;
const api = new ApiSimulada();

test.use({ baseURL: URL_WEB, viewport: { width: 390, height: 844 } });
// Um teste por vez: todos usam a mesma porta para a api simulada.
test.describe.configure({ mode: "default" });

test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "sessao", value: "token", url: URL_WEB, httpOnly: true }]);
});
test.afterEach(() => api.desligar());

function criarEspera() {
  let liberar = () => {};
  const promessa = new Promise<void>((pronto) => (liberar = pronto));
  return { promessa, liberar };
}

test("com a api fora do ar mostra o erro, e tentar de novo recupera o painel", async ({ page }) => {
  await page.goto("/anotacoes");
  const alerta = page.getByRole("main").getByRole("alert");
  await expect(alerta).toContainText("Não foi possível carregar suas anotações");
  await expect(page.getByRole("heading", { level: 1, name: "Anotações" })).toBeVisible();

  // Ainda fora do ar: o aviso continua, sem quebrar a tela.
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeEnabled();
  await expect(alerta).toBeVisible();

  api.responder = ({ pagina }) => paginaDe(3, pagina);
  await api.ligar();
  await page.getByRole("button", { name: "Tentar de novo" }).click();

  await expect(page.getByText("3 anotações", { exact: true })).toBeVisible();
  await expect(alerta).toBeHidden();
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(page.getByRole("dialog").getByText("Ana Souza")).toBeVisible();
});

test("o erro de uma busca não fica preso na busca seguinte", async ({ page }) => {
  api.responder = ({ busca, pagina }) => {
    if (busca === "falha") throw new Error("falha simulada");
    return paginaDe(3, pagina);
  };
  await api.ligar();
  await page.goto("/anotacoes?busca=falha");
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();

  await campo(page, "Buscar nas anotações").fill("nota");
  await campo(page, "Buscar nas anotações").press("Enter");

  await expect(page.getByText("3 anotações", { exact: true })).toBeVisible();
});

test("mostra o carregamento ao abrir o painel e a cada busca", async ({ page }) => {
  // O carregamento aparece antes de o pedido chegar à api: liberado, vale também para os que chegarem depois.
  let espera = criarEspera();
  api.responder = async ({ pagina }) => {
    await espera.promessa;
    return paginaDe(3, pagina);
  };
  await api.ligar();
  const carregando = page.getByText("Carregando anotações…").filter({ visible: true });

  await page.goto("/anotacoes", { waitUntil: "commit" });
  await expect(carregando).toBeVisible();
  espera.liberar();
  await expect(page.getByText("3 anotações", { exact: true })).toBeVisible();

  espera = criarEspera();
  await campo(page, "Buscar nas anotações").fill("nota");
  await campo(page, "Buscar nas anotações").press("Enter");
  await expect(carregando).toBeVisible();
  espera.liberar();
  await expect(page.getByText("3 anotações", { exact: true })).toBeVisible();
});

test("uma busca antiga que demora mais não aparece no lugar da nova", async ({ page }) => {
  const lenta = criarEspera();
  const recebidas: string[] = [];
  api.responder = async ({ busca, pagina }) => {
    recebidas.push(busca);
    if (busca === "re") await lenta.promessa;
    return paginaDe(busca === "re" ? 9 : busca === "reu" ? 4 : 3, pagina);
  };
  await api.ligar();
  await page.goto("/anotacoes");
  await expect(page.getByText("3 anotações", { exact: true })).toBeVisible();

  await campo(page, "Buscar nas anotações").pressSequentially("re");
  await expect.poll(() => recebidas).toContain("re");
  await campo(page, "Buscar nas anotações").pressSequentially("u");
  await expect(page.getByText("4 anotações", { exact: true })).toBeVisible();
  const respostaLenta = page.waitForEvent("requestfinished").catch(() => undefined);
  lenta.liberar();
  await Promise.race([respostaLenta, page.evaluate(() => new Promise((r) => requestIdleCallback(r)))]);

  await expect(page.getByText("4 anotações", { exact: true })).toBeVisible();
  await expect(page.getByText("9 anotações", { exact: true })).toHaveCount(0);
  await expect(campo(page, "Buscar nas anotações")).toHaveValue("reu");
  await expect(page).toHaveURL("/anotacoes?busca=reu");
});

test("mudar o filtro com o Carregar mais em andamento começa da primeira página", async ({ page }) => {
  const espera = criarEspera();
  api.responder = async ({ situacao, pagina }) => {
    if (pagina === 2) await espera.promessa;
    return paginaDe(situacao === "ativas" ? 30 : 45, pagina);
  };
  await api.ligar();
  await page.goto("/anotacoes");
  const cards = page.getByRole("main").getByRole("listitem");
  await page.getByRole("button", { name: "Carregar mais" }).click();
  await expect(page.getByRole("button", { name: "Carregando…" })).toBeVisible();

  await page.getByRole("link", { name: "Ativas" }).click();

  await expect(page.getByText("30 anotações", { exact: true })).toBeVisible();
  espera.liberar();
  await expect(page.getByRole("button", { name: "Carregar mais" })).toBeVisible();
  await expect(cards).toHaveCount(20);
  await page.getByRole("button", { name: "Carregar mais" }).click();
  await expect(cards).toHaveCount(30);
});

test("falha ao carregar mais mantém a lista e deixa tentar de novo", async ({ page }) => {
  let isComFalha = true;
  api.responder = ({ pagina }) => {
    if (pagina === 2 && isComFalha) throw new Error("falha simulada");
    return paginaDe(25, pagina);
  };
  await api.ligar();
  await page.goto("/anotacoes");
  const cards = page.getByRole("main").getByRole("listitem");
  await expect(cards).toHaveCount(20);

  await page.getByRole("button", { name: "Carregar mais" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(/Não foi possível carregar mais anotações/);
  await expect(cards).toHaveCount(20);

  isComFalha = false;
  await page.getByRole("button", { name: "Carregar mais" }).click();
  await expect(cards).toHaveCount(25);
});

test("com a api fora do ar, a tela da anotação mostra o erro, e não a página 404", async ({ page }) => {
  await page.goto("/anotacoes/00000000-0000-7000-8000-000000000001");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Não foi possível carregar a anotação");
  await expect(page.getByRole("heading", { name: "Anotação não encontrada" })).toHaveCount(0);
});
