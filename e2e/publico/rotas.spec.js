import { expect, test } from "../fixtures/publico.mjs";
import { CLUSTER, POST, POST_2, POST_ACHADO_NA_BUSCA, SEASON } from "../fixtures/dados.mjs";

// TEST-08: rotas públicas do blog com a API simulada (e2e/fixtures). O aviso de cookies
// já foi respondido ("essential"): não cobre a tela e nenhuma medição liga.
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem("cookiesAccepted", "essential"));
});

test.afterEach(async ({ api, externos }) => {
  // Toda chamada à API tinha resposta combinada, e nada saiu para a internet
  expect(api.semMock).toEqual([]);
  expect(externos.requisicoes).toEqual([]);
});

test("home lista os artigos, os fixados e a season", async ({ page }) => {
  await page.goto("/blog");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Fixado na vitrine, lista paginada e season em destaque
  await expect(page.getByRole("link", { name: new RegExp(POST.title) }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(POST_2.title) }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(POST_ACHADO_NA_BUSCA.title) }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(SEASON.title) }).first()).toBeVisible();
});

test("página do post mostra título, texto, breadcrumb e artigos relacionados", async ({ page, api }) => {
  await page.goto(`/blog/${POST.slug}`);
  await expect(page.getByRole("heading", { level: 1, name: POST.title })).toBeVisible();
  await expect(page.getByText("Texto do artigo de teste sobre medição.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Comece pela decisão" })).toBeVisible();
  await expect.poll(() => api.chamadas.some((c) => c.caminho === `/posts/slug/${POST.slug}`)).toBe(true);
  // O post vem de /posts/slug/:slug; o resto da página (relacionados) vem da mesma API simulada
  await expect(page.getByRole("link", { name: new RegExp(POST_2.title) }).first()).toBeVisible();
});

test("post que não existe mostra a página de não encontrado", async ({ page }) => {
  await page.goto("/blog/nao-existe");
  await expect(page.getByRole("heading", { level: 1, name: POST.title })).toHaveCount(0);
  await expect(page.getByText(/não encontrad/i).first()).toBeVisible();
});

test("página da season lista os episódios em ordem", async ({ page }) => {
  await page.goto(`/seasons/${SEASON.slug}`);
  await expect(page.getByRole("heading", { level: 1, name: SEASON.title })).toBeVisible();
  const episodios = page.locator("ol > li");
  await expect(episodios).toHaveCount(2);
  await expect(episodios.nth(0)).toContainText(POST.title);
  await expect(episodios.nth(1)).toContainText(POST_2.title);
  await expect(page.getByText("2 episódios")).toBeVisible();
});

test("página do tema mostra o pilar e os artigos do tema", async ({ page }) => {
  await page.goto(`/temas/${CLUSTER.slug}`);
  await expect(page.getByRole("heading", { level: 1, name: CLUSTER.title })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Comece por aqui" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(POST.title) }).first()).toHaveAttribute("href", `/blog/${POST.slug}`);
  await expect(page.getByRole("heading", { name: "Para aprofundar" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(POST_2.title) }).first()).toBeVisible();
});

test("tema que não existe mostra não encontrado", async ({ page, api }) => {
  api.respostas["GET /clusters/nenhum"] = { body: null };
  await page.goto("/temas/nenhum");
  await expect(page.getByRole("heading", { level: 1, name: "Tema não encontrado" })).toBeVisible();
});

test("busca filtra a lista, vai para a URL e limpa", async ({ page, api }) => {
  await page.goto("/blog");
  await page.getByPlaceholder("Buscar artigo...").fill("seo");
  await expect(page).toHaveURL(/[?&]q=seo/);
  await expect.poll(() => api.chamadas.some((c) => c.caminho === "/posts/published" && c.query.search === "seo")).toBe(true);
  await expect(page.getByRole("link", { name: new RegExp(POST_ACHADO_NA_BUSCA.title) }).first()).toBeVisible();
  // Só o resultado da busca fica na lista (o fixado da vitrine some com filtro ativo)
  await expect(page.getByRole("link", { name: new RegExp(POST_2.title) })).toHaveCount(0);

  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(page.getByRole("link", { name: new RegExp(POST_2.title) }).first()).toBeVisible();
});

test("busca por link direto (?q=) já vem filtrada", async ({ page, api }) => {
  await page.goto("/blog?q=seo");
  await expect(page.getByPlaceholder("Buscar artigo...")).toHaveValue("seo");
  await expect(page.getByRole("link", { name: new RegExp(POST_ACHADO_NA_BUSCA.title) }).first()).toBeVisible();
  expect(api.chamadas.filter((c) => c.caminho === "/posts/published").every((c) => c.query.search === "seo")).toBe(true);
});
