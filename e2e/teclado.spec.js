import { expect, test } from "@playwright/test";
import { E2E } from "./config.mjs";

// Painel só com o teclado: menu recolhível, atalhos e foco.
async function login(page) {
  await page.goto("/admin/login");
  await page.getByRole("region", { name: "Aviso de cookies" }).getByRole("button", { name: "Recusar" }).click();
  await page.getByRole("button", { name: "Entrar com email e senha (reserva)" }).click();
  await page.getByPlaceholder("Email").fill(E2E.email);
  await page.getByPlaceholder("Senha").fill(E2E.password);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
}

const largura = async (page) => (await page.locator("#admin-sidebar").boundingBox()).width;
const recuo = (page) => page.evaluate(() => getComputedStyle(document.body).paddingLeft);

test("menu recolhe com Ctrl+B, continua ao recarregar e não rouba o negrito do editor", async ({ page }) => {
  await login(page);
  expect(await largura(page)).toBe(240);
  await page.keyboard.press("Control+b");
  await expect.poll(() => largura(page)).toBe(64);
  expect(await recuo(page)).toBe("64px");

  await page.reload();
  await expect(page.getByRole("button", { name: "Menu lateral" })).toHaveAttribute("aria-expanded", "false");
  expect(await largura(page)).toBe(64);

  await page.locator("#admin-sidebar").getByRole("link", { name: "Calendário" }).focus();
  await expect(page.getByText("G C", { exact: true })).toBeVisible();

  await page.goto("/admin/create-post");
  await page.locator(".ProseMirror").first().click();
  await page.keyboard.press("Control+b");
  await page.keyboard.type("negrito");
  await expect(page.locator(".ProseMirror strong")).toHaveText("negrito");
  expect(await largura(page)).toBe(64);
});

test("navega sem mouse: pular para o conteúdo, lista de atalhos e G + letra", async ({ page }) => {
  await login(page);
  await page.reload();
  await expect(page.getByRole("button", { name: "Menu lateral" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Pular para o conteúdo" })).toBeFocused();
  await page.keyboard.press("?");
  await expect(page.getByRole("dialog", { name: "Atalhos do teclado" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("g");
  await page.keyboard.press("c");
  await expect(page).toHaveURL(/\/admin\/calendar/);
  await expect(page.getByRole("main")).toBeFocused();
});
