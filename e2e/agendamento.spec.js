import { expect, test } from "@playwright/test";
import { E2E } from "./config.mjs";

// TEST-08: o caminho inteiro de um post agendado, com o backend de verdade.
// criar no editor → agendar → a data chega → rotina diária (cron) → post no ar
// → aviso por email fica pendente (sem email configurado) no Dashboard e em Envios.
const TITLE = "Post de ponta a ponta do agendamento";
const SLUG = "post-de-ponta-a-ponta-do-agendamento";

async function login(page) {
  await page.goto("/admin/login");
  // O aviso de cookies cobre a barra de salvar do editor
  await page.getByRole("region", { name: "Aviso de cookies" }).getByRole("button", { name: "Recusar" }).click();
  await page.getByRole("button", { name: "Entrar com email e senha (reserva)" }).click();
  await page.getByPlaceholder("Email").fill(E2E.email);
  await page.getByPlaceholder("Senha").fill(E2E.password);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
}

test("post agendado vai ao ar pela rotina diária e deixa o aviso em Envios", async ({ page, request }) => {
  await login(page);

  // 1. Criar e agendar pelo editor, na primeira data que o editor aceita
  await page.goto("/admin/create-post");
  await page.getByRole("textbox", { name: "Título *" }).fill(TITLE);
  await page.locator(".ProseMirror").first().click();
  await page.keyboard.type("Conteúdo do teste de ponta a ponta: criar, agendar e publicar pela rotina.");
  await page.locator("aside").getByRole("button", { name: "Tecnologia", exact: true }).click();
  await page.getByRole("radio", { name: /Agendado/ }).check();
  const date = page.locator("#plannedAt");
  const firstDay = await date.getAttribute("min");
  expect(firstDay).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await date.fill(firstDay);
  await page.getByRole("button", { name: "Agendar publicação" }).click();
  await expect(page.getByText("Post agendado")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/posts\/[a-f0-9]{24}$/);

  // Agendado ainda não é público
  expect((await request.get(`${E2E.apiUrl}/posts/slug/${SLUG}`)).status()).toBe(404);

  // 2. A data chega e a rotina diária roda (a mesma rota que a Vercel chama às 9h)
  const vencer = await request.post(`${E2E.controlUrl}/vencer-agendados`);
  expect(await vencer.json()).toEqual({ vencidos: 1 });
  const cron = await request.get(`${E2E.apiUrl}/cron/daily`, { headers: { Authorization: `Bearer ${E2E.cronSecret}` } });
  expect(cron.ok()).toBe(true);
  expect((await cron.json()).published).toEqual([TITLE]);

  // 3. No ar, para o leitor
  await page.goto(`/blog/${SLUG}`);
  await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();

  // 4. O aviso por email não saiu (sem email configurado) e aparece para o admin
  await page.goto("/admin");
  const notice = page.getByRole("status").filter({ hasText: "1 aviso de post publicado não foi enviado" });
  await expect(notice.getByRole("link", { name: TITLE })).toHaveAttribute("href", /^\/admin\/campaigns\/[a-f0-9]{24}$/);

  await page.goto("/admin/campaigns");
  await expect(page.getByText(`Novo artigo: ${TITLE} | marck0101`)).toBeVisible();
});
