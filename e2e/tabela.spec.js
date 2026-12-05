import { expect, test } from "@playwright/test";
import { E2E } from "./config.mjs";

// P-20261203-06: tabela no editor do post, com o backend de verdade (sanitizeHtml).
// Inserir pela barra → salvar → abrir de novo: a tabela volta com linhas e
// colunas, o HTML guardado não tem style e salvar de novo não muda nada.
const TITLE = "Post com tabela no editor";

async function login(page) {
  await page.goto("/admin/login");
  await page.getByRole("region", { name: "Aviso de cookies" }).getByRole("button", { name: "Recusar" }).click();
  await page.getByRole("button", { name: "Entrar com email e senha (reserva)" }).click();
  await page.getByPlaceholder("Email").fill(E2E.email);
  await page.getByPlaceholder("Senha").fill(E2E.password);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
}

test("tabela inserida no editor é salva e reabre igual", async ({ page }) => {
  await login(page);

  await page.goto("/admin/create-post");
  await page.getByRole("textbox", { name: "Título *" }).fill(TITLE);
  const editor = page.locator(".ProseMirror").first();
  await editor.click();
  await page.keyboard.type("Comparação das faixas de uso:");

  await page.getByRole("button", { name: /^Inserir tabela/ }).click();
  // Tab anda de célula em célula
  for (const cell of ["Faixa", "Tokens por mês", "Exemplo", "Pequena", "até 1 milhão", "atendimento"]) {
    await page.keyboard.type(cell);
    await page.keyboard.press("Tab");
  }
  // Comandos de tabela só aparecem com o cursor dentro dela
  await page.getByRole("button", { name: "Linha abaixo" }).click();
  await expect(editor.locator("table tr")).toHaveCount(4);
  await page.getByRole("button", { name: "Apagar linha" }).click();
  await expect(editor.locator("table tr")).toHaveCount(3);

  await page.locator("aside").getByRole("button", { name: "Tecnologia", exact: true }).click();
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Rascunho salvo")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/posts\/[a-f0-9]{24}$/);
  const id = page.url().split("/").pop();

  // O que o backend guardou: tabela sem style nem colgroup
  // Sessão do painel (cookie) vale também para o page.request
  const saved = await page.request.get(`${E2E.apiUrl}/posts/${id}`);
  expect(saved.ok()).toBe(true);
  const content = (await saved.json()).content;
  expect(content).toContain("<th><p>Tokens por mês</p></th>");
  expect(content).toContain("<td><p>até 1 milhão</p></td>");
  expect(content).not.toMatch(/style=|<colgroup/);

  // Abrir de novo: linhas e colunas no lugar, sem "alterações não salvas"
  await page.reload();
  await expect(editor.locator("table tr")).toHaveCount(3);
  await expect(editor.locator("table th")).toHaveCount(3);
  await expect(editor.locator("table td")).toHaveCount(6);
  await expect(editor.locator("table th").nth(1)).toHaveText("Tokens por mês");
  await expect(page.getByText("Tudo salvo")).toBeVisible();
});
