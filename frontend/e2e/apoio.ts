import { expect, type Page, type TestInfo } from "@playwright/test";

/** URL da API (para conferir os números exibidos contra a fonte). */
export const API_URL = process.env.E2E_API_URL ?? "http://localhost:8080";

/** Contas da carga inicial da API (README). */
export const contas = {
  maria: { email: "maria@semeie.org", senha: "Semeie@123" },
  restaurante: { email: "restaurante@semeie.org", senha: "Semeie@123" },
  banco: { email: "banco@semeie.org", senha: "Semeie@123" },
  instituto: { email: "instituto@semeie.org", senha: "Semeie@123" },
  admin: { email: "admin@semeie.org", senha: "Admin@12345" },
};

export async function entrar(page: Page, conta: { email: string; senha: string }) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(conta.email);
  await page.getByLabel("Senha", { exact: true }).fill(conta.senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

/**
 * A sessão vive em um cookie HttpOnly (o JWT fica só em memória), então limpar o localStorage não desloga:
 * é preciso usar o botão "Sair" da área logada, que revoga o token no servidor e apaga o cookie.
 * Há um botão na barra lateral (desktop) e outro no cabeçalho (celular); usamos o que estiver visível.
 */
export async function sair(page: Page) {
  const revogacao = page.waitForResponse((r) => r.url().endsWith("/api/auth/sair") && r.request().method() === "POST");
  await page.getByTestId("botao-sair").filter({ visible: true }).click();
  await revogacao;
  await expect(page).toHaveURL(/\/entrar/);
}

/** Captura de tela por projeto (desktop/celular), para conferência visual. */
export async function capturar(page: Page, info: TestInfo, nome: string) {
  // Rola a página inteira para disparar as animações de entrada (elas começam quando a seção aparece).
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1200);
  // Responsividade: nenhuma página pode ter rolagem horizontal.
  const estouro = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(estouro, `rolagem horizontal de ${estouro}px em ${nome}`).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `e2e/.capturas/${info.project.name}/${nome}.png`, fullPage: true });
}

const p = (n: number) => String(n).padStart(2, "0");

/** "AAAA-MM-DD" daqui a n dias (fuso local). */
export function dataISO(dias: number) {
  const d = new Date(Date.now() + dias * 86_400_000);
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Valor de <input type="datetime-local"> daqui a n dias, às hh:00. */
export function dataHoraLocal(dias: number, hora: number) {
  return `${dataISO(dias)}T${p(hora)}:00`;
}

/** CPF e CNPJ válidos e aleatórios, para cadastros únicos a cada execução. */
export function gerarCpf() {
  const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  for (const tam of [9, 10]) {
    const soma = n.slice(0, tam).reduce((a, d, i) => a + d * (tam + 1 - i), 0);
    const r = (soma * 10) % 11;
    n.push(r === 10 ? 0 : r);
  }
  return n.join("");
}

export function gerarCnpj() {
  const n = [...Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)), 0, 0, 0, 1];
  for (const pesos of [
    [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
    [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  ]) {
    const r = pesos.reduce((a, peso, i) => a + n[i] * peso, 0) % 11;
    n.push(r < 2 ? 0 : 11 - r);
  }
  return n.join("");
}
