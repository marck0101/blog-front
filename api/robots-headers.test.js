import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Páginas pessoais/sem conteúdo próprio ficam fora das buscas também para robô
// que não roda JavaScript: o <SEO robots="noindex"> só aparece depois do React.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const vercel = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));

// Regex no mesmo formato que o Vercel aplica ao "source" (path-to-regexp simples)
function robotsFor(path) {
  return vercel.headers
    .filter((h) => new RegExp(`^${h.source}$`).test(path))
    .flatMap((h) => h.headers)
    .filter((h) => h.key === "X-Robots-Tag")
    .map((h) => h.value);
}

describe("vercel.json: X-Robots-Tag", () => {
  it.each(["/favoritos", "/privacidade", "/cancelar-inscricao", "/admin", "/admin/posts", "/r/abc.def"])(
    "%s sai com noindex",
    (path) => {
      expect(robotsFor(path).join(",")).toContain("noindex");
    }
  );

  it.each(["/blog", "/blog/um-post", "/seasons", "/sugestoes"])("%s continua indexável", (path) => {
    expect(robotsFor(path)).toEqual([]);
  });
});

// /sugestoes é servida pelo index.html estático (sem canonical no HTML antes do React) e aceita
// ?de=/temas/x. O Google indexou a URL com o parâmetro; o canonical vai também no cabeçalho HTTP
// Link, que vale para robô sem JavaScript e ignora a query string (o "source" do Vercel só casa o caminho).
describe("vercel.json: canonical de /sugestoes", () => {
  const linkFor = (path) =>
    vercel.headers
      .filter((h) => new RegExp(`^${h.source}$`).test(path))
      .flatMap((h) => h.headers)
      .filter((h) => h.key === "Link")
      .map((h) => h.value);

  it("envia Link rel=canonical sem query string", () => {
    expect(linkFor("/sugestoes")).toEqual(['<https://blog.marck0101.com.br/sugestoes>; rel="canonical"']);
  });

  it.each(["/blog", "/sobre", "/favoritos"])("%s não ganha esse Link", (path) => {
    expect(linkFor(path)).toEqual([]);
  });
});

// Redirecionador de cliques do prospect0101: marck0101.com.br/r/<token> vai para o backend, que
// confere a assinatura e responde 302 (blog-backend, app/routes/redirect.routes.js).
describe("vercel.json: /r/<token>", () => {
  it("reescreve para o backend", () => {
    const r = vercel.rewrites.find((x) => x.source === "/r/:token");
    expect(r?.destination).toBe("https://api.blog.marck0101.com.br/r/:token");
  });
});

describe("vercel.json: sitemap em índice", () => {
  it.each(["sitemap", "sitemap-posts", "sitemap-temas", "sitemap-paginas"])("/%s.xml vai para a API", (name) => {
    const rule = vercel.rewrites.find((r) => r.source === `/${name}.xml`);
    expect(rule?.destination).toBe(`https://api.blog.marck0101.com.br/${name}.xml`);
  });
});
