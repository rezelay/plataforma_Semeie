import { expect, test } from "@playwright/test";
import { capturar, contas, dataISO, entrar, gerarCnpj, gerarCpf } from "./apoio";

test.describe("Regras, erros e perfis", () => {
  test("login inválido mostra a mensagem da API sem dizer qual campo errou", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("maria@semeie.org");
    await page.getByLabel("Senha", { exact: true }).fill("senha-errada-123");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/entrar/);
  });

  test("validade vencida: erro aparece junto ao campo (RN02)", async ({ page }, info) => {
    await entrar(page, contas.maria);
    await page.goto("/doador/doacoes/nova");
    await page.getByLabel("Descrição").fill("Arroz vencido");
    await page.getByLabel("Categoria").selectOption("Graos");
    await page.getByLabel("Quantidade").fill("0");
    await page.getByLabel("Data de validade").fill(dataISO(-3));
    await page.getByLabel("Endereço de coleta").fill("Rua A");
    await page.getByRole("button", { name: "Cadastrar e escolher destino" }).click();
    await expect(page.getByText("RN02: a validade já passou.")).toBeVisible();
    await expect(page.getByText("RN04: a quantidade deve ser maior que zero.")).toBeVisible();
    await expect(page.getByLabel("Data de validade")).toHaveAttribute("aria-invalid", "true");
    await capturar(page, info, "30-erros-formulario");
  });

  test("restaurante vê os campos da RN13 e o servidor aplica a regra", async ({ page }, info) => {
    await entrar(page, contas.restaurante);
    await page.goto("/doador/doacoes/nova");
    await expect(page.getByLabel("Preparado em")).toBeVisible();
    await expect(page.getByLabel("Ficou exposto em vitrine e não foi vendido")).toBeVisible();
    await page.getByLabel("Descrição").fill("Marmitas do almoço");
    await page.getByLabel("Categoria").selectOption("RefeicaoPronta");
    await page.getByLabel("Quantidade").fill("20");
    await page.getByLabel("Unidade").selectOption("Unidades");
    await page.getByLabel("Data de validade").fill(dataISO(3));
    await page.getByLabel("Endereço de coleta").fill("SCLN 210, Asa Norte");
    await page.getByRole("button", { name: "Cadastrar e escolher destino" }).click();
    await expect(page.getByText("RN13: informe quando o alimento foi preparado.")).toBeVisible();
    await capturar(page, info, "31-restaurante-rn13");
  });

  test("organização pendente vê o status de verificação e não cria campanha", async ({ page }, info) => {
    await entrar(page, contas.instituto);
    await expect(page).toHaveURL(/\/organizacao$/);
    await expect(page.getByRole("heading", { name: /Cadastro em análise/ })).toBeVisible();
    await page.goto("/organizacao/campanhas/nova");
    await expect(page.getByText("Disponível após a verificação")).toBeVisible();
    await capturar(page, info, "40-org-pendente");
  });

  test("perfil errado é levado ao próprio painel", async ({ page }) => {
    await entrar(page, contas.maria);
    await page.goto("/admin/usuarios");
    await expect(page).toHaveURL(/\/doador$/);
  });

  test("cadastro de organização em duas etapas termina em análise", async ({ page }, info) => {
    const sufixo = Date.now();
    await page.goto("/cadastro?perfil=organizacao");
    await page.getByLabel("Nome do responsável").fill("Responsável E2E");
    await page.getByLabel("E-mail").fill(`org.e2e.${sufixo}@exemplo.com`);
    await page.getByLabel("Senha").fill("SenhaForte123");
    await page.getByLabel("CPF ou CNPJ do responsável").fill(gerarCpf());
    await page.getByLabel("Cidade").fill("Brasília");
    await capturar(page, info, "41-cadastro-etapa1");
    await page.getByRole("button", { name: "Continuar" }).click();

    await page.getByLabel("Nome da organização").fill(`Cozinha Solidária E2E ${sufixo}`);
    await page.getByLabel("CNPJ").fill(gerarCnpj());
    await page.getByLabel("Contato").fill("(61) 98888-0000");
    await page.getByLabel("Endereço completo").fill("QR 100, Samambaia");
    await page.getByLabel("Grãos").check();
    await page.getByLabel("Hortifrúti").check();
    await capturar(page, info, "42-cadastro-etapa2");
    await page.getByRole("button", { name: "Enviar para verificação" }).click();
    await expect(page.getByText("Tudo certo por aqui!")).toBeVisible();
    await page.getByRole("link", { name: "Ir para o painel" }).click();
    await expect(page.getByRole("heading", { name: /Cadastro em análise/ })).toBeVisible();
  });

  test("administrador vê a fila e a reprovação exige motivo", async ({ page }, info) => {
    await entrar(page, contas.admin);
    await expect(page).toHaveURL(/\/admin$/);
    const cartao = page.getByRole("listitem").filter({ hasText: "Instituto Mãos que Alimentam" });
    await expect(cartao).toBeVisible();
    await capturar(page, info, "50-admin-fila");
    await cartao.getByRole("button", { name: "Reprovar" }).click();
    const dialogo = page.getByRole("dialog");
    await dialogo.getByRole("button", { name: "Reprovar" }).click();
    await expect(dialogo.getByText("Informe o motivo.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialogo).toBeHidden();

    await page.goto("/admin/usuarios");
    await expect(page.getByText("maria@semeie.org")).toBeVisible();
    await capturar(page, info, "51-admin-usuarios");
  });
});
