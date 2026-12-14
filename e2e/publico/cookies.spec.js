import { expect, test } from "../fixtures/publico.mjs";
import { POST } from "../fixtures/dados.mjs";

// TEST-08 / LGPD: GA4, Clarity e Pixel só podem ser pedidos depois do "Aceitar".
//
// Como o teste fala com a produção sem tocar nela: o navegador resolve
// blog.marck0101.com.br para 127.0.0.1 (playwright.publico.config.js), então o app roda no
// hostname de produção, que é o que liga a medição (PROD_HOSTS em src/utils/analytics.js).
// O fixture `externos` bloqueia e registra qualquer requisição para outro host.
// Pedidas ao aceitar. google-analytics.com não entra: quem fala com ele é o gtag.js real, que o
// teste substitui por um script vazio (o aviso de hosts abaixo ainda o aceita, caso apareça).
const FERRAMENTAS = ["clarity", "facebook", "googletagmanager"];

const banner = (page) => page.getByRole("region", { name: "Aviso de cookies" });

// O app adia a medição até a 1ª interação ou 3 s depois do load (LOAD_DELAY). Esperar mais que
// isso garante que "não pediu" não é só "ainda não deu tempo".
const ESPERA_ATE_O_ADIAMENTO = 3_500;

test("o host do teste é o de produção (senão o teste não provaria nada)", async ({ page }) => {
  await page.goto(`/blog/${POST.slug}`);
  expect(await page.evaluate(() => window.location.hostname)).toBe("blog.marck0101.com.br");
});

test("sem resposta ao aviso: nenhuma medição é pedida, nem depois da interação e do adiamento", async ({ page, externos }) => {
  await page.goto(`/blog/${POST.slug}`);
  await expect(banner(page)).toBeVisible();
  // Interage (o app liga a medição na 1ª interação) e deixa passar o adiamento de 3 s
  await page.mouse.wheel(0, 400);
  await page.keyboard.press("Tab");
  await page.waitForTimeout(ESPERA_ATE_O_ADIAMENTO);
  await expect(banner(page)).toBeVisible();
  expect(externos.requisicoes).toEqual([]);
  expect(await page.evaluate(() => ({ gtag: typeof window.gtag, clarity: typeof window.clarity, fbq: typeof window.fbq }))).toEqual({
    gtag: "undefined",
    clarity: "undefined",
    fbq: "undefined",
  });
});

test("Recusar: guarda 'essential', fecha o aviso e nenhuma medição é pedida", async ({ page, externos }) => {
  await page.goto(`/blog/${POST.slug}`);
  await banner(page).getByRole("button", { name: "Recusar" }).click();
  await expect(banner(page)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("cookiesAccepted"))).toBe("essential");

  // Navega pelo app e deixa passar o adiamento: continua sem pedir nada
  await page.getByRole("link", { name: "Blog", exact: true }).first().click();
  await page.waitForTimeout(ESPERA_ATE_O_ADIAMENTO);
  expect(externos.requisicoes).toEqual([]);

  // A escolha vale na próxima visita: o aviso não volta e nada é pedido
  await page.reload();
  await expect(banner(page)).toHaveCount(0);
  await page.waitForTimeout(ESPERA_ATE_O_ADIAMENTO);
  expect(externos.requisicoes).toEqual([]);
});

test("Aceitar: guarda 'all' e só então GA4, Clarity e Pixel são pedidos", async ({ page, externos }) => {
  await page.goto(`/blog/${POST.slug}`);
  await expect(banner(page)).toBeVisible();
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(500);
  expect(externos.requisicoes).toEqual([]); // antes de aceitar, nada

  await banner(page).getByRole("button", { name: "Aceitar" }).click();
  await expect(banner(page)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("cookiesAccepted"))).toBe("all");

  await expect.poll(() => externos.medicao(), { timeout: 10_000 }).toEqual(expect.arrayContaining(FERRAMENTAS));
  // Os endereços exatos do app
  const urls = externos.requisicoes.map((r) => r.url);
  expect(urls.some((u) => u.startsWith("https://www.googletagmanager.com/gtag/js?id=G-YMX46P4H2P"))).toBe(true);
  expect(urls.some((u) => u.startsWith("https://www.clarity.ms/tag/"))).toBe(true);
  expect(urls.some((u) => u === "https://connect.facebook.net/en_US/fbevents.js")).toBe(true);
  // Só as ferramentas conhecidas: nenhum outro host externo
  expect(externos.hosts().every((h) => /googletagmanager\.com|clarity\.ms|connect\.facebook\.net|google-analytics\.com|facebook\.com/.test(h))).toBe(true);
});

test("quem já aceitou antes: as ferramentas carregam sem mostrar o aviso", async ({ page, context, externos }) => {
  await context.addInitScript(() => localStorage.setItem("cookiesAccepted", "all"));
  await page.goto(`/blog/${POST.slug}`);
  await expect(banner(page)).toHaveCount(0);
  await expect.poll(() => externos.medicao(), { timeout: 10_000 }).toEqual(expect.arrayContaining(FERRAMENTAS));
});

test("/admin nunca é medido, mesmo com 'Aceitar'", async ({ page, context, externos }) => {
  await context.addInitScript(() => localStorage.setItem("cookiesAccepted", "all"));
  await page.goto("/admin/login");
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(ESPERA_ATE_O_ADIAMENTO);
  expect(externos.requisicoes).toEqual([]);
});
