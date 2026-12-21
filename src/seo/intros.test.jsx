import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aboutPage, clusterPage, preDiagnosticoPage, seasonPage } from "../../api/prerender";
import PageIntro from "../components/PageIntro";
import { TEMAS, temaUrl } from "../utils/temas";
import { ABOUT_HTML } from "./about";
import { INTRO_SLUGS, paginaIntro, seasonIntro, temaIntro } from "./intros";

const words = (html) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
const todos = [...INTRO_SLUGS.temas.map(temaIntro), ...INTRO_SLUGS.seasons.map(seasonIntro), ...INTRO_SLUGS.paginas.map(paginaIntro)];

describe("textos de tema e season (P-20261217-09)", () => {
  it("todo tema do blog tem texto, e nenhum texto sobra sem tema", () => {
    expect([...INTRO_SLUGS.temas].sort()).toEqual(TEMAS.map((t) => t.slug).sort());
  });

  it("cada texto tem corpo próprio, intertítulos e link para artigo", () => {
    for (const html of todos) {
      expect(words(html)).toBeGreaterThan(200);
      expect(html).toContain("<h2>");
      expect(html).not.toContain("<h1");
      expect(html).toMatch(/href="\/blog\/[a-z0-9-]+"/);
    }
    expect(new Set(todos).size).toBe(todos.length);
  });

  it("link interno sem domínio e sem barra final; externo só em https, sem UTM", () => {
    for (const html of [...todos, ABOUT_HTML]) {
      for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
        expect(href).toMatch(/^(\/[a-z0-9/-]*[a-z0-9]|https:\/\/.+)$/);
        expect(href).not.toContain("blog.marck0101.com.br");
        expect(href).not.toContain("utm_");
      }
    }
  });

  it("slug desconhecido não quebra e não mostra nada", () => {
    expect(temaIntro("nao-existe")).toBe("");
    expect(seasonIntro("constructor")).toBe("");
    const { container } = render(<PageIntro html="" />);
    expect(container.innerHTML).toBe("");
  });

  it("o mesmo texto sai na página e no HTML do prerender", () => {
    const slug = "trafego-pago-medido";
    render(<PageIntro html={temaIntro(slug)} />);
    expect(screen.getByRole("heading", { name: "O que é tráfego pago medido" })).toBeTruthy();
    expect(clusterPage({ cluster: { slug, title: "T", description: "d" }, pillar: null, posts: [] }).root).toContain(temaIntro(slug));

    const season = { slug: "seguranca-e-pauta-de-diretoria", title: "S", description: "d" };
    expect(seasonPage({ season, posts: [] }).root).toContain(seasonIntro(season.slug));
    for (const s of INTRO_SLUGS.seasons) {
      expect(seasonPage({ season: { ...season, slug: s }, posts: [] }).root).toContain(seasonIntro(s));
    }
    expect(seasonPage({ season: { ...season, slug: "sem-texto" }, posts: [] }).root).not.toContain("O que você leva desta série");
    expect(preDiagnosticoPage().root).toContain(paginaIntro("pre-diagnostico"));
  });

  it("/sobre aponta para todos os temas", () => {
    for (const t of TEMAS) expect(aboutPage().root).toContain(`href="${temaUrl(t.slug)}"`);
  });
});
