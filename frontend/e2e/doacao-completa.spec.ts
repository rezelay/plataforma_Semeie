import { expect, test } from "@playwright/test";
import { capturar, contas, dataHoraLocal, dataISO, entrar, sair } from "./apoio";

/**
 * Fluxo completo pedido: cadastro → direcionamento → aceite → agendamento → coleta → entrega,
 * alternando entre a doadora (Maria) e a organização verificada (Banco de Alimentos Asa Norte).
 */
test("doação completa, do cadastro à entrega", async ({ page }, info) => {
  const descricao = `Feijão carioca E2E ${Date.now()}`;
  let urlDoacao = "";

  await test.step("doadora cadastra a doação", async () => {
    await entrar(page, contas.maria);
    await expect(page).toHaveURL(/\/doador$/);
    await capturar(page, info, "10-doador-painel");

    await page.goto("/doador/doacoes/nova");
    await page.getByLabel("Descrição").fill(descricao);
    await page.getByLabel("Categoria").selectOption("Graos");
    await page.getByLabel("Quantidade").fill("15");
    await page.getByLabel("Unidade").selectOption("Kg");
    await page.getByLabel("Data de validade").fill(dataISO(10));
    await page.getByLabel("Endereço de coleta").fill("QNM 12, Conjunto C, Ceilândia");
    // Doadora pessoa física: os campos de restaurante (RN13) não aparecem.
    await expect(page.getByLabel("Preparado em")).toHaveCount(0);
    await capturar(page, info, "11-nova-doacao");
    await page.getByRole("button", { name: "Cadastrar e escolher destino" }).click();
    await expect(page).toHaveURL(/\/doador\/doacoes\/[0-9a-f-]+/);
    urlDoacao = new URL(page.url()).pathname;
  });

  await test.step("doadora escolhe a organização sugerida", async () => {
    const destino = page.locator("#destino");
    const linha = destino.getByRole("listitem").filter({ hasText: "Banco de Alimentos Asa Norte" });
    await expect(linha).toBeVisible();
    await capturar(page, info, "12-destinos");
    await linha.getByRole("button", { name: "Escolher" }).click();
    const dialogo = page.getByRole("dialog");
    await expect(dialogo).toContainText("24 horas");
    await dialogo.getByRole("button", { name: "Enviar doação" }).click();
    await expect(page.getByText("Prazo para resposta")).toBeVisible();
    await expect(page.getByText("Enviada à organização")).toBeVisible();
    await capturar(page, info, "13-aguardando-resposta");
  });

  await test.step("organização aceita, agenda, registra a coleta e confirma a entrega", async () => {
    await sair(page);
    await entrar(page, contas.banco);
    await page.goto("/organizacao/doacoes?status=Cadastrada");
    const cartao = page.getByRole("listitem").filter({ hasText: descricao });
    await expect(cartao).toBeVisible();
    await capturar(page, info, "20-org-recebidas");
    await cartao.getByRole("link", { name: /Ver detalhes/ }).click();
    await expect(page).toHaveURL(/\/organizacao\/doacoes\/[0-9a-f-]+/);

    // A lista de recebidas também tem botões "Aceitar doação" (um por doação pendente): durante a troca de
    // página eles ainda estão na tela, então as ações são buscadas só dentro do painel da página de detalhe.
    const acoes = page.getByTestId("acoes-organizacao");
    const cabecalho = page.locator("header").filter({ hasText: "Acompanhe cada" });
    await acoes.getByTestId("botao-aceitar-doacao").click();
    await expect(cabecalho).toContainText("Aceita");

    await acoes.getByLabel("Data e horário da coleta").fill(dataHoraLocal(1, 14));
    await acoes.getByTestId("botao-agendar-coleta").click();
    await expect(cabecalho).toContainText("Coleta agendada");
    await capturar(page, info, "21-org-coleta-agendada");

    await acoes.getByTestId("botao-registrar-coleta").click();
    await expect(cabecalho).toContainText("Coletada");
    await acoes.getByTestId("botao-confirmar-entrega").click();
    await expect(cabecalho).toContainText("Entregue");
    await expect(acoes.getByText("Entrega confirmada. Obrigado!")).toBeVisible();
  });

  await test.step("doadora vê a linha do tempo completa e as notificações", async () => {
    await sair(page);
    await entrar(page, contas.maria);
    await page.goto(urlDoacao);
    const linhaDoTempo = page.getByRole("list", { name: "Linha do tempo da doação" });
    await expect(linhaDoTempo.getByRole("listitem")).toHaveCount(6);
    await expect(linhaDoTempo).not.toContainText("pendente");
    await capturar(page, info, "14-linha-do-tempo-entregue");

    await page.goto("/doador/notificacoes");
    await expect(page.getByText(/Sua doação foi entregue por Banco de Alimentos Asa Norte/).first()).toBeVisible();
    await capturar(page, info, "15-notificacoes");
  });
});
