import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import handler from "./prerender";
import { conferir, lerSitemap, ROTAS_INVENTADAS } from "../scripts/conferir-sitemap.mjs";

// P-20270102-01: toda URL do sitemap responde 200 e endereço inventado responde 404,
// passando pelas reescritas reais do vercel.json e pelo prerender, com a API simulada.
// Contra o site no ar, a mesma conferência roda com `npm run conferir:sitemap`.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const vercel = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));

const BASE = "https://blog.marck0101.com.br";
const POST = { _id: "a".repeat(24), slug: "post-real", title: "Post", category: "tecnologia", publishedAt: "2026-12-01T12:00:00Z", content: "<p>Oi</p>" };
const SEASON = { season: { slug: "season-real", title: "Season" }, posts: [POST] };
const TEMA = { cluster: { slug: "tema-real", title: "Tema", description: "d" }, pillar: null, posts: [POST] };

// Uma URL de cada formato que o backend põe no sitemap (sitemap.routes.js)
const PAGINAS = ["/blog", "/sobre", "/pre-diagnostico", "/seasons"];
const SITEMAP = {
  "/sitemap.xml": ["/sitemap-posts.xml", "/sitemap-temas.xml", "/sitemap-paginas.xml"],
  "/sitemap-posts.xml": ["/blog/post-real"],
  "/sitemap-temas.xml": ["/temas/tema-real", "/seasons/season-real"],
  "/sitemap-paginas.xml": PAGINAS,
};
const xml = (paths) => paths.map((p) => `<url><loc>${BASE}${p}</loc></url>`).join("");

const resposta = (status, body, headers = {}) => ({
  ok: status < 400,
  status,
  headers: new Headers(headers),
  json: async () => body,
  text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
});

// API do blog: só existem o post, o tema e a season acima
function api(url) {
  const { pathname } = new URL(url);
  if (pathname.endsWith("/posts/slug/post-real")) return resposta(200, POST);
  if (pathname.endsWith("/clusters/tema-real")) return resposta(200, TEMA);
  if (pathname.endsWith("/seasons/season-real")) return resposta(200, SEASON);
  if (pathname.endsWith("/posts/published")) return resposta(200, { posts: [POST], total: 1 });
  if (/\/(posts\/slug|clusters|seasons)\/[^/]+$/.test(pathname)) return resposta(404, { message: "não encontrado" });
  return resposta(200, []);
}

// Mesmo caminho da Vercel: 1ª reescrita que casa; sem reescrita, public/404.html
function queryDaReescrita(pathname) {
  for (const { source, destination } of vercel.rewrites) {
    const nomes = [...source.matchAll(/:(\w+)/g)].map((m) => m[1]);
    const casa = pathname.match(new RegExp(`^${source.replace(/:\w+\*/g, "(.+)").replace(/:\w+/g, "([^/]+)")}$`));
    if (!casa) continue;
    const url = new URL(nomes.reduce((d, nome, i) => d.replace(`:${nome}`, casa[i + 1]), destination), BASE);
    return { destino: url.pathname, query: Object.fromEntries(url.searchParams) };
  }
  return null;
}

async function site(url) {
  const { pathname } = new URL(url);
  if (SITEMAP[pathname]) return resposta(200, xml(SITEMAP[pathname]));
  const rota = queryDaReescrita(pathname);
  if (!rota) return resposta(404, '<meta name="robots" content="noindex">');
  if (rota.destino !== "/api/prerender") return resposta(200, "");
  let status = 200;
  let body = "";
  const res = { setHeader() {}, status(s) { status = s; return res; }, send(b) { body = b; return res; }, end() { return res; } };
  await handler({ query: rota.query }, res);
  return resposta(status, body);
}

describe("sitemap e 404 pelo caminho de produção", () => {
  process.env.PRERENDER_SHELL_FILE = "index.html";
  vi.stubGlobal("fetch", vi.fn(async (url) => api(String(url))));
  afterEach(() => vi.clearAllMocks());

  it("lê os sitemaps do índice sem repetir URL", async () => {
    const urls = await lerSitemap(BASE, site);
    expect(urls).toHaveLength(7);
    expect(new Set(urls).size).toBe(7);
  });

  it("toda URL do sitemap dá 200 e toda rota inventada dá 404 com noindex", async () => {
    const r = await conferir(BASE, site);
    expect(r.falhas).toEqual([]);
    expect(r.linhas.filter((l) => l.esperado === 200)).toHaveLength(7);
    expect(r.linhas.filter((l) => l.esperado === 404)).toHaveLength(ROTAS_INVENTADAS.length);
  });

  it("a conferência acusa soft 404, URL do sitemap quebrada e sitemap vazio", async () => {
    const soft = await conferir(BASE, async (u) => (ROTAS_INVENTADAS.some((p) => u.endsWith(p)) ? resposta(200, "") : site(u)));
    expect(soft.falhas).toHaveLength(ROTAS_INVENTADAS.length);

    const quebrada = await conferir(BASE, async (u) => (u.endsWith("/blog/post-real") ? resposta(404, "") : site(u)));
    expect(quebrada.falhas.map((f) => f.url)).toEqual([`${BASE}/blog/post-real`]);

    await expect(conferir(BASE, async (u) => (SITEMAP[new URL(u).pathname] ? resposta(200, "") : site(u)))).rejects.toThrow("sitemap vazio");
  });
});
