import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { API_URL, BLOG_FAQ, DEFAULT_IMAGE, SEASONS_FAQ, blogHomeSchema, postImage, postSchema, resolveSiteFaq, seasonRobots, seasonsIndexSchema, ROBOTS_INDEX } from "./site";

describe("imagem de compartilhamento do post (capa automática)", () => {
  const base = { slug: "meu-post", title: "Meu post", publishedAt: "2026-11-13T12:00:00Z", updatedAt: "2026-11-20T12:00:00Z" };

  it("capa própria em JPEG/PNG nunca é trocada", () => {
    expect(postImage({ ...base, coverImage: "https://x.com/capa.jpg" })).toBe("https://x.com/capa.jpg");
    expect(postImage({ ...base, coverImage: "https://x.com/capa.png?x=1" })).toBe("https://x.com/capa.png?x=1");
  });

  it("capa em WebP sai como JPEG 1200x630 pela API (LinkedIn não lê WebP)", () => {
    const v = new Date(base.updatedAt).getTime();
    const url = postImage({ ...base, coverImage: "https://storage.googleapis.com/b/covers/1.webp" });
    expect(url).toBe(`${API_URL}/posts/slug/meu-post/og.jpg?v=${v}`);
    expect(postImage({ slug: "meu-post", coverImage: "https://x.com/capa.webp" })).toBe(`${API_URL}/posts/slug/meu-post/og.jpg`);
    // sem slug não há como montar a rota: mantém a capa
    expect(postImage({ coverImage: "https://x.com/capa.webp" })).toBe("https://x.com/capa.webp");
  });

  it("sem capa usa a capa automática da API, com versão pela data de edição", () => {
    expect(postImage(base)).toBe(`${API_URL}/posts/slug/meu-post/cover.png?v=${new Date(base.updatedAt).getTime()}`);
  });

  it("sem capa e sem data de edição, a URL sai sem versão", () => {
    expect(postImage({ slug: "meu-post" })).toBe(`${API_URL}/posts/slug/meu-post/cover.png`);
  });

  it("sem slug cai na imagem padrão do site", () => {
    expect(postImage({ title: "x" })).toBe(DEFAULT_IMAGE);
    expect(postImage(null)).toBe(DEFAULT_IMAGE);
  });

  it("slug é escapado na URL", () => {
    expect(postImage({ slug: "a/b?c" })).toContain("/slug/a%2Fb%3Fc/cover.png");
  });

  it("JSON-LD usa a capa automática quando não há capa própria", () => {
    const post = postSchema(base)["@graph"].find((n) => n["@type"] === "BlogPosting");
    expect(post.image).toEqual([postImage(base)]);
  });
});

describe("dateModified do JSON-LD: só mudança de conteúdo", () => {
  const modified = (post) => postSchema(post)["@graph"].find((n) => n["@type"] === "BlogPosting").dateModified;
  const base = { slug: "meu-post", title: "Meu post", publishedAt: "2026-11-13T12:00:00Z", updatedAt: "2026-11-26T12:00:00Z" };

  it("usa contentUpdatedAt quando existe", () => {
    expect(modified({ ...base, contentUpdatedAt: "2026-11-20T12:00:00Z" })).toBe("2026-11-20T12:00:00Z");
  });

  it("sem contentUpdatedAt cai em publishedAt, nunca em updatedAt", () => {
    expect(modified(base)).toBe(base.publishedAt);
  });
});

describe("autoCoverUrl", () => {
  it("acrescenta tema e versão; sem slug devolve vazio", async () => {
    const { autoCoverUrl } = await import("./site");
    expect(autoCoverUrl({ slug: "a", updatedAt: "2026-11-01T00:00:00Z" }, "escuro")).toMatch(/\/posts\/slug\/a\/cover\.png\?v=\d+&tema=escuro$/);
    expect(autoCoverUrl({ slug: "a" })).toMatch(/cover\.png$/);
    expect(autoCoverUrl({})).toBe("");
  });
});

describe("Person schema", () => {
  it("sameAs exato", async () => {
    const { PERSON } = await import("./site");
    expect(PERSON.sameAs).toEqual([
      "https://www.linkedin.com/in/marcos-henrique-corr%C3%AAa-618392209/",
      "https://github.com/marck0101",
      "https://marck0101.com.br/",
      "https://blog.marck0101.com.br/",
      "https://servicos.marck0101.com.br/",
      "https://marck0101.blogspot.com/",
    ]);
    expect(PERSON.worksFor).toEqual({ "@id": "https://marck0101.com.br/#negocio" });
  });
  it("Negócio: @id único nos 4 sites, fundador é o Person do portfólio, sem endereço", async () => {
    const { NEGOCIO } = await import("./site");
    expect(NEGOCIO).toEqual({
      "@type": "ProfessionalService",
      "@id": "https://marck0101.com.br/#negocio",
      name: "marck0101",
      url: "https://servicos.marck0101.com.br/",
      telephone: "+5555996337049",
      areaServed: [
        { "@type": "City", name: "Santa Rosa", containedInPlace: { "@type": "State", name: "Rio Grande do Sul" } },
        { "@type": "AdministrativeArea", name: "Região noroeste do Rio Grande do Sul" },
        { "@type": "Country", name: "Brasil" },
      ],
      founder: { "@id": "https://marck0101.com.br/#person" },
    });
  });
  it("os grafos de home e sobre incluem o Negócio", async () => {
    const { blogHomeSchema } = await import("./site");
    const { aboutSchema } = await import("./about");
    for (const g of [blogHomeSchema([]), aboutSchema()]) {
      expect(g["@graph"].some((n) => n["@id"] === "https://marck0101.com.br/#negocio")).toBe(true);
    }
  });
});

// OPS-01: a API é a fonte única do FAQ; BLOG_FAQ e SEASONS_FAQ são a reserva embutida.
// FAQ_HASH é o MESMO valor de tests/site/faq.test.mjs no blog-backend: texto mudou lá,
// copie para cá e atualize o hash nos dois repositórios.
describe("FAQ do blog: reserva igual à fonte da API", () => {
  const FAQ_HASH = "74c47403de0c02a279bb1d15d8904603c97293bc7a606c3b31578eeade2223d1";

  it("o conteúdo da reserva bate com o hash do backend", () => {
    const hash = createHash("sha256").update(JSON.stringify({ blog: BLOG_FAQ, seasons: SEASONS_FAQ })).digest("hex");
    expect(hash).toBe(FAQ_HASH);
  });

  it("copy: sem pequeno/grande/PME (usar negócios locais)", () => {
    expect(JSON.stringify([...BLOG_FAQ, ...SEASONS_FAQ])).not.toMatch(/\b(pequen[oa]s?|grandes?|PMEs?)\b/i);
  });

  it("resolveSiteFaq usa a resposta da API quando válida", () => {
    const raw = { blog: [{ question: "P?", answer: "R." }], seasons: [{ question: "Q?", answer: "S." }] };
    expect(resolveSiteFaq(raw)).toEqual(raw);
  });

  it("resolveSiteFaq cai na reserva se a API vier vazia, nula ou fora do formato", () => {
    for (const raw of [undefined, null, {}, { blog: "x", seasons: [] }, { blog: [{ question: "", answer: "" }] }]) {
      expect(resolveSiteFaq(raw)).toEqual({ blog: BLOG_FAQ, seasons: SEASONS_FAQ });
    }
  });

  it("resolveSiteFaq troca só a lista válida", () => {
    const blog = [{ question: "P?", answer: "R." }];
    expect(resolveSiteFaq({ blog, seasons: null })).toEqual({ blog, seasons: SEASONS_FAQ });
  });

  it("o schema FAQPage usa o FAQ recebido (API), não só a reserva", () => {
    const faq = [{ question: "Nova?", answer: "Sim." }];
    const json = JSON.stringify(blogHomeSchema([], faq));
    expect(json).toContain("Nova?");
    expect(json).not.toContain(BLOG_FAQ[0].question);
    expect(JSON.stringify(seasonsIndexSchema([], faq))).toContain("Nova?");
  });
});

describe("robots da season (mesmo limite do sitemap no blog-backend)", () => {
  it("menos de 3 posts publicados: noindex, follow; 3 ou mais: indexável", () => {
    expect(seasonRobots([])).toBe("noindex, follow");
    expect(seasonRobots(undefined)).toBe("noindex, follow");
    expect(seasonRobots([{}, {}])).toBe("noindex, follow");
    expect(seasonRobots([{}, {}, {}])).toBe(ROBOTS_INDEX);
  });
});
