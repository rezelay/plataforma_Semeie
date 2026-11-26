import { expect, test } from "@playwright/test";
import { API_URL, capturar } from "./apoio";

test.describe("Páginas públicas", () => {
  test("início mostra o painel de impacto com dados da API", async ({ page, request }, info) => {
    const impacto = await (await request.get(`${API_URL}/api/impacto`)).json();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Comida boa não se desperdiça");
    const painel = page.locator("#impacto");
    await painel.scrollIntoViewIfNeeded();
    // O contador anima de 0 até o valor; o texto final fica disponível para leitores de tela.
    await expect(painel).toContainText(`valor final: ${impacto.organizacoesVerificadas}`);
    await expect(painel).toContainText("doações entregues");
    await capturar(page, info, "01-inicio");
  });

  test("lista de campanhas filtra por categoria e abre o detalhe com progresso", async ({ page }, info) => {
    await page.goto("/campanhas");
    const cards = page.getByRole("article");
    await expect(cards.first()).toBeVisible();
    await capturar(page, info, "02-campanhas");

    await page.getByRole("group", { name: "Filtrar por categoria" }).getByRole("button", { name: "Carnes" }).click();
    await expect(page).toHaveURL(/categoria=Carnes/);
    await expect(page.getByText("Nenhuma campanha encontrada")).toBeVisible();
    await page.getByRole("button", { name: "Limpar filtros" }).click();

    await page.getByRole("link", { name: "Cestas de Natal" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Cestas de Natal" })).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Progresso da meta" })).toBeVisible();
    await expect(page.getByText("Banco de Alimentos Asa Norte")).toBeVisible();
    await capturar(page, info, "03-campanha-detalhe");
  });

  test("rota inexistente mostra a página 404", async ({ page }, info) => {
    await page.goto("/nao-existe/de-jeito-nenhum");
    await expect(page.getByText("Erro 404")).toBeVisible();
    await expect(page.getByRole("link", { name: "Voltar ao início" })).toBeVisible();
    await capturar(page, info, "04-404");
  });

  test("rota protegida sem login vai para o login e guarda o destino", async ({ page }) => {
    await page.goto("/doador/doacoes");
    await expect(page).toHaveURL(/\/entrar\?voltar=%2Fdoador%2Fdoacoes/);
    await expect(page.getByText("Entre para continuar de onde parou.")).toBeVisible();
  });

  test("respeita prefers-reduced-motion (contadores já mostram o valor final)", async ({ browser, request }) => {
    const impacto = await (await request.get(`${API_URL}/api/impacto`)).json();
    const contexto = await browser.newContext({ reducedMotion: "reduce", baseURL: test.info().project.use.baseURL });
    const page = await contexto.newPage();
    await page.goto("/");
    await page.locator("#impacto").scrollIntoViewIfNeeded();
    const visivel = page.locator("#impacto strong").first();
    await expect(visivel).toContainText(String(impacto.doacoesEntregues), { timeout: 1500 });
    await contexto.close();
  });
});
