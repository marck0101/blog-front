import { describe, expect, it } from "vitest";
import { aboutPage, clusterPage, homePage, postPage, postRedirectPath, privacyPage, preDiagnosticoPage, seasonPage, seasonsIndexPage, SITE_NAV_LINKS } from "./prerender";
import { TEMAS } from "../src/utils/temas.js";

// BIZ-04: link antigo de post vira 301 para o endereço atual
describe("postRedirectPath", () => {
  it("endereço atual: sem redirecionamento", () => {
    expect(postRedirectPath("guia-seo", { slug: "guia-seo" })).toBeNull();
  });

  it("post não encontrado: sem redirecionamento (fica 404)", () => {
    expect(postRedirectPath("x", null)).toBeNull();
  });

  it("endereço antigo: leva ao atual", () => {
    expect(postRedirectPath("guia-antigo", { slug: "guia-seo" })).toBe("/blog/guia-seo");
  });

  it("mantém UTMs e outros parâmetros do visitante, sem os da reescrita", () => {
    const path = postRedirectPath("guia-antigo", { slug: "guia-seo" }, {
      slug: "guia-antigo",
      utm_source: "linkedin",
      utm_medium: "social",
    });
    expect(path).toBe("/blog/guia-seo?utm_source=linkedin&utm_medium=social");
  });
});

// Sumário e âncoras: o HTML do servidor sai igual ao do React (PostToc)
describe("post no prerender", () => {
  const render = async (tocOn, content) => {
    const { vi } = await import("vitest");
    const { default: handler } = await import("./prerender");
    const post = {
      _id: "a".repeat(24),
      slug: "teste",
      title: "Teste",
      category: "tecnologia",
      publishedAt: "2026-11-13T12:00:00Z",
      content: content || "<p>Oi</p><h2>Começo</h2><p>a</p><h2>Meio &amp; fim</h2><h3>Detalhe</h3><h2>Fim</h2>",
    };
    // O index.html do projeto (tem o marcador que o prerender exige)
    const { readFileSync } = await import("node:fs");
    const shell = readFileSync("index.html", "utf8");
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      const json = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) });
      if (String(url).includes("/posts/slug/")) return json(post);
      if (String(url).includes("/settings/features")) return json({ features: { toc: tocOn } });
      if (String(url).includes("/api/")) return json([]);
      return { ok: true, status: 200, text: async () => shell, json: async () => ({}) };
    }));
    let body = "";
    const res = { setHeader() {}, status() { return res; }, send(b) { body = b; return res; }, end() { return res; } };
    await handler({ query: { slug: "teste" } }, res);
    vi.unstubAllGlobals();
    return body;
  };

  it("tem ids nos intertítulos e o sumário com 3+ seções", async () => {
    const body = await render(true);
    expect(body).toContain('<h2 id="comeco">Começo</h2>');
    expect(body).toContain('<h2 id="meio-fim">Meio &amp; fim</h2>');
    expect(body).toContain('<h3 id="detalhe">Detalhe</h3>');
    expect(body).toContain('aria-label="Sumário do post"');
    expect(body).toContain('<a href="#meio-fim" class="hover:underline">Meio &amp; fim</a>');
  });

  it("títulos já numerados: o sumário do HTML não numera de novo", async () => {
    const body = await render(true, "<h2>1 Introdução</h2><p>a</p><h2>2 Objetivo</h2><h2>3 Conclusão</h2>");
    expect(body).toMatch(/<ol class="[^"]*list-none/);
    expect(body).not.toMatch(/<ol class="[^"]*list-decimal/);
  });

  it("sumário desligado no painel não entra no HTML (as âncoras ficam)", async () => {
    const body = await render(false);
    expect(body).toContain('<h2 id="comeco">Começo</h2>');
    expect(body).not.toContain('aria-label="Sumário do post"');
  });

  it("leitura em caminhos: todos os trechos e atributos saem no HTML, sem hidden, e o título não repete o id da seção", async () => {
    const body = await render(
      true,
      '<p>Intro</p><div data-path-choice="p1" data-path-step="1"><p><a href="#caminho-a">A</a></p></div>' +
        '<section id="caminho-a" data-path="p1" data-path-branch="a"><h2>Caminho A</h2><p>texto a</p></section>' +
        '<section id="final" data-path="p1" data-path-end="final"><h2>Final</h2></section>'
    );
    expect(body).toContain('<div data-path-choice="p1" data-path-step="1">');
    expect(body).toContain('<section id="caminho-a" data-path="p1" data-path-branch="a">');
    expect(body).toContain('<section id="final" data-path="p1" data-path-end="final">');
    expect(body).toContain("texto a");
    expect(body).toContain('<h2 id="caminho-a-2">Caminho A</h2>');
    expect(body).not.toMatch(/<(section|div)[^>]*\shidden/);
  });
});

describe("espaço da inscrição do topo do post no prerender", () => {
  it("reserva a altura da caixa entre a resposta direta e o texto (sem pulo ao montar)", () => {
    const { root } = postPage({ _id: "b".repeat(24), slug: "p", title: "P", directAnswer: "Resposta.", content: "<p>Texto</p>" });
    const resposta = root.indexOf("Resposta.");
    const espaco = root.indexOf('class="pr-newsletter-topo mt-8"');
    const texto = root.indexOf('class="post-content');
    expect(resposta).toBeGreaterThan(-1);
    expect(espaco).toBeGreaterThan(resposta);
    expect(texto).toBeGreaterThan(espaco);
    expect(root).toMatch(/\.pr-newsletter-topo\{min-height:\d+px\}/);
  });
});

describe("política de privacidade no prerender", () => {
  const { head, body } = privacyPage();

  it("noindex, título e canonical próprios", () => {
    expect(head).toContain('name="robots" content="noindex"');
    expect(head).toContain("<title data-prerender>Política de Privacidade");
    expect(head).toContain('rel="canonical" href="https://blog.marck0101.com.br/privacidade"');
  });

  it("texto completo para quem não roda JavaScript", () => {
    expect(body).toContain("<h1>Política de Privacidade</h1>");
    expect(body).toContain("Quais dados coletamos");
    expect(body).toContain("Seus direitos (LGPD)");
    expect(body.length).toBeGreaterThan(5000);
  });

  it("sem dados estruturados (página noindex)", () => {
    expect(head).not.toContain("application/ld+json");
  });
});

describe("tema (cluster) no prerender", () => {
  const cluster = { slug: "dashboards-e-bi", title: "Dashboards e BI de marketing", description: "Dashboards que o cliente abre todo dia." };
  const pillar = { _id: "1", slug: "pilar", title: "Pilar <b>", directAnswer: "Resposta direta do pilar." };
  const posts = [{ _id: "2", slug: "satelite", title: "Satélite", excerpt: "Resumo" }];
  const { head, root: body } = clusterPage({ cluster, pillar, posts });

  it("título, canonical e CollectionPage com o pilar primeiro", () => {
    expect(head).toContain("<title data-prerender>Dashboards e BI de marketing | Tema |");
    expect(head).toContain('rel="canonical" href="https://blog.marck0101.com.br/temas/dashboards-e-bi"');
    const schema = JSON.parse(head.match(/<script data-prerender type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const page = schema["@graph"].find((n) => n["@type"] === "CollectionPage");
    expect(page.mainEntity.itemListElement.map((i) => i.url)).toEqual([
      "https://blog.marck0101.com.br/blog/pilar",
      "https://blog.marck0101.com.br/blog/satelite",
    ]);
  });

  it("links do pilar e dos relacionados para quem não roda JS, com HTML escapado", () => {
    expect(body).toContain('<a href="/blog/pilar">Pilar &lt;b&gt;</a>');
    expect(body).toContain("Resposta direta do pilar.");
    expect(body).toContain('<li><a href="/blog/satelite">Satélite</a> — Resumo</li>');
  });

  it("tema sem pilar e com season: a série vira a porta de entrada", () => {
    const seg = { slug: "seguranca-na-diretoria", title: "Segurança", description: "x", season: "seguranca-e-pauta-de-diretoria" };
    const out = clusterPage({ cluster: seg, pillar: null, posts }).root;
    expect(out).toContain("Comece pela série");
    expect(out).toContain('href="/seasons/seguranca-e-pauta-de-diretoria"');
    // Com pilar, o pilar vem primeiro e a série não aparece
    expect(clusterPage({ cluster: seg, pillar, posts }).root).not.toContain("Comece pela série");
  });
});

describe("post com tema no prerender", () => {
  const cluster = {
    cluster: { slug: "dashboards-e-bi", title: "Dashboards e BI" },
    pillar: { slug: "pilar", title: "O pilar" },
    posts: [{ slug: "atual", title: "Atual" }, { slug: "vizinho", title: "Vizinho" }],
  };
  const post = { _id: "1", slug: "atual", title: "Atual", content: "<p>Texto do post.</p>", category: "tecnologia", cluster: "dashboards-e-bi", publishedAt: "2026-11-20" };

  it("tema no breadcrumb, pilar e vizinhos no fim, isPartOf aponta a página do tema", () => {
    const { head, root } = postPage(post, { cluster });
    expect(root).toContain('<a href="/temas/dashboards-e-bi" class="hover:underline dark:hover:text-gray-100">Dashboards e BI</a>');
    expect(root).toContain('aria-label="Mais deste tema: Dashboards e BI"');
    expect(root).toContain('<a href="/blog/pilar"');
    expect(root).toContain('<a href="/blog/vizinho"');
    expect(root).not.toContain('<a href="/blog/atual"');
    expect(head).toContain('"@id":"https://blog.marck0101.com.br/temas/dashboards-e-bi#page"');
  });

  it("post sem tema não muda", () => {
    const { root } = postPage({ ...post, cluster: null }, { cluster: null });
    // O rodapé de navegação linka todos os temas; o corpo do post (até o </main>) não
    expect(root.slice(0, root.indexOf("</main>"))).not.toContain("/temas/");
    expect(root).not.toContain("Quer isso no seu negócio?");
  });

  it("bloco 'Quer isso no seu negócio?' com o serviço do tema, sem UTM", () => {
    const { root } = postPage(post, { cluster });
    expect(root).toContain("Quer isso no seu negócio?");
    expect(root).toContain('<a href="https://servicos.marck0101.com.br/servicos/dashboard"');
    expect(root).not.toContain("utm_");
  });

  it("tema com vários serviços lista todos", () => {
    const { root } = postPage({ ...post, cluster: "site-rapido-e-encontravel" }, { cluster: null });
    for (const s of ["performance", "seo-geo", "gmb"]) expect(root).toContain(`https://servicos.marck0101.com.br/servicos/${s}"`);
  });

  it("tema sem serviços (seguranca-na-diretoria) não tem o bloco", () => {
    const { root } = postPage({ ...post, cluster: "seguranca-na-diretoria" }, { cluster: null });
    expect(root).not.toContain("Quer isso no seu negócio?");
    expect(root).not.toContain("servicos.marck0101.com.br");
  });
});

describe("página sobre no prerender", () => {
  const { head, root: body } = aboutPage();

  it("linka o portfólio, o sobre do portfólio e o catálogo, sem UTM", () => {
    expect(body).toContain('href="https://marck0101.com.br/portfolio"');
    expect(body).toContain('href="https://marck0101.com.br/about"');
    expect(body).toContain('href="https://servicos.marck0101.com.br/"');
    expect(body).not.toContain("utm_");
    const schema = JSON.parse(head.match(/<script data-prerender type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    expect(schema["@graph"].find((n) => n["@id"] === "https://marck0101.com.br/#negocio")).toMatchObject({ name: "marck0101", url: "https://servicos.marck0101.com.br/", telephone: "+5555996337049" });
  });

  it("indexável, com ProfilePage e o Person com área atendida", () => {
    expect(head).toContain('name="robots" content="index, follow');
    expect(head).toContain('rel="canonical" href="https://blog.marck0101.com.br/sobre"');
    const schema = JSON.parse(head.match(/<script data-prerender type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const types = schema["@graph"].map((n) => n["@type"]);
    expect(types).toEqual(expect.arrayContaining(["ProfilePage", "Person"]));
    const person = schema["@graph"].find((n) => n["@type"] === "Person");
    expect(person.areaServed.map((a) => a.name)).toContain("Noroeste do Rio Grande do Sul");
  });

  it("texto completo para quem não roda JavaScript", () => {
    expect(body).toContain("<h1>Sobre o autor</h1>");
    expect(body).toContain("Quem escreve");
    expect(body).toContain("noroeste do Rio Grande do Sul");
  });
});

describe("og:image do post no prerender", () => {
  const post = { _id: "b".repeat(24), slug: "sem-capa", title: "Sem capa", category: "tecnologia", publishedAt: "2026-11-13T12:00:00Z", content: "<p>Oi</p>" };

  it("sem capa própria aponta para a capa automática", () => {
    const { head } = postPage(post);
    expect(head).toContain('property="og:image" content="https://api.blog.marck0101.com.br/api/posts/slug/sem-capa/cover.png');
    expect(head).toContain('name="twitter:image" content="https://api.blog.marck0101.com.br/api/posts/slug/sem-capa/cover.png');
  });

  it("capa própria em JPEG continua valendo", () => {
    const { head } = postPage({ ...post, coverImage: "https://x.com/capa.jpg" });
    expect(head).toContain('property="og:image" content="https://x.com/capa.jpg"');
    expect(head).not.toContain("cover.png");
  });

  it("capa em WebP vira JPEG 1200x630 (LinkedIn não gera prévia com WebP)", () => {
    const { head } = postPage({ ...post, coverImage: "https://x.com/capa.webp" });
    expect(head).toContain('property="og:image" content="https://api.blog.marck0101.com.br/api/posts/slug/sem-capa/og.jpg"');
    expect(head).toContain('name="twitter:image" content="https://api.blog.marck0101.com.br/api/posts/slug/sem-capa/og.jpg"');
    expect(head).toContain('property="og:image:type" content="image/jpeg"');
    expect(head).toContain('property="og:image:width" content="1200"');
    expect(head).toContain('property="og:image:height" content="630"');
    expect(head).not.toMatch(/<meta[^>]*image[^>]*\.webp/);
  });
});

// O que o LinkedInBot recebe no HTML inicial, com e sem UTM na URL
describe("meta tags do post para o LinkedInBot", () => {
  const LINKEDIN_UA = "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)";
  const post = {
    _id: "c".repeat(24),
    slug: "midia-paga-na-pratica",
    title: "Nomenclatura de campanhas e UTM",
    category: "trafego",
    excerpt: "Padrão de nomenclatura e UTM.",
    coverImage: "https://storage.googleapis.com/blog-post-storage.firebasestorage.app/covers/1795898819277.webp",
    publishedAt: "2026-11-13T12:00:00Z",
    content: "<p>Oi</p>",
  };

  const request = async (query) => {
    const { vi } = await import("vitest");
    const { default: handler } = await import("./prerender");
    const { readFileSync } = await import("node:fs");
    const shell = readFileSync("index.html", "utf8");
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      const json = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) });
      if (String(url).includes("/posts/slug/")) return json(post);
      if (String(url).includes("/api/")) return json([]);
      return { ok: true, status: 200, text: async () => shell, json: async () => ({}) };
    }));
    let body = "";
    const res = { setHeader() {}, status() { return res; }, send(b) { body = b; return res; }, end() { return res; } };
    await handler({ query, headers: { "user-agent": LINKEDIN_UA } }, res);
    vi.unstubAllGlobals();
    return body;
  };

  const metas = (body) => ({
    ogTitle: body.match(/property="og:title" content="([^"]*)"/)?.[1],
    ogDesc: body.match(/property="og:description" content="([^"]*)"/)?.[1],
    ogType: body.match(/property="og:type" content="([^"]*)"/)?.[1],
    ogUrl: body.match(/property="og:url" content="([^"]*)"/)?.[1],
    canonical: body.match(/rel="canonical" href="([^"]*)"/)?.[1],
    ogImage: body.match(/property="og:image" content="([^"]*)"/)?.[1],
    twImage: body.match(/name="twitter:image" content="([^"]*)"/)?.[1],
  });

  it.each([
    ["sem UTM", { slug: post.slug }],
    ["com UTM", { slug: post.slug, utm_source: "linkedin", utm_medium: "social", utm_campaign: "midia-paga" }],
  ])("HTML inicial traz as meta tags completas, %s", async (_nome, query) => {
    const m = metas(await request(query));
    expect(m.ogTitle).toContain("Nomenclatura de campanhas e UTM");
    expect(m.ogDesc).toBeTruthy();
    expect(m.ogType).toBe("article");
    // URL canônica e og:url nunca levam UTM
    expect(m.ogUrl).toBe(`https://blog.marck0101.com.br/blog/${post.slug}`);
    expect(m.canonical).toBe(m.ogUrl);
    // imagem absoluta https, em JPEG (não WebP)
    expect(m.ogImage).toMatch(/^https:\/\/api\.blog\.marck0101\.com\.br\/api\/posts\/slug\/[^/]+\/og\.jpg/);
    expect(m.twImage).toBe(m.ogImage);
  });
});

// Shell local: o dist/index.html do próprio deploy evita servir o shell do deploy anterior
describe("prerender: shell do próprio deploy", () => {
  it("usa o arquivo local e não busca index.html pelo domínio", async () => {
    const { vi } = await import("vitest");
    process.env.PRERENDER_SHELL_FILE = "index.html";
    const { default: handler } = await import("./prerender");
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => [], text: async () => "[]" }));
    vi.stubGlobal("fetch", fetchMock);
    const headers = {};
    let body = "";
    const res = { setHeader(k, v) { headers[k] = v; }, status() { return res; }, send(b) { body = b; return res; }, end() { return res; } };
    await handler({ query: { page: "privacidade" } }, res);
    vi.unstubAllGlobals();
    delete process.env.PRERENDER_SHELL_FILE;
    expect(headers["X-Prerender-Shell"]).toBe("local");
    expect(body).toContain('id="root"');
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("index.html"))).toBe(false);
  });

  it("sem o arquivo, volta a buscar pelo domínio", async () => {
    const { vi } = await import("vitest");
    process.env.PRERENDER_SHELL_FILE = "nao-existe/index.html";
    const { default: handler } = await import("./prerender");
    const { readFileSync } = await import("node:fs");
    const shell = readFileSync("index.html", "utf8");
    vi.stubGlobal("fetch", vi.fn(async (url) =>
      String(url).includes("/api/")
        ? { ok: true, status: 200, json: async () => [], text: async () => "[]" }
        : { ok: true, status: 200, text: async () => shell, json: async () => ({}) }));
    const headers = {};
    const res = { setHeader(k, v) { headers[k] = v; }, status() { return res; }, send() { return res; }, end() { return res; } };
    await handler({ query: { page: "privacidade" } }, res);
    vi.unstubAllGlobals();
    delete process.env.PRERENDER_SHELL_FILE;
    expect(headers["X-Prerender-Shell"]).toBe("fetch");
  });
});

describe("serviços no prerender (R8.2)", () => {
  it("tema com serviços lista os links no HTML", () => {
    const cluster = { slug: "trafego-pago-medido", title: "Tráfego", description: "d" };
    const { root: body } = clusterPage({ cluster, pillar: null, posts: [] });
    expect(body).toContain("Quer que eu faça isso por você?");
    expect(body).toContain('<a href="https://servicos.marck0101.com.br/servicos/trafego">Anúncios no Google e no Instagram (tráfego pago)</a>');
    expect(body).toContain("/servicos/tagueamento");
  });

  it("tema sem serviços não ganha o bloco", () => {
    const cluster = { slug: "seguranca-na-diretoria", title: "Segurança", description: "d" };
    expect(clusterPage({ cluster, pillar: null, posts: [] }).root).not.toContain("Quer que eu faça isso");
  });

  it("post do tema mostra o bloco de serviços", () => {
    const post = { _id: "a".repeat(24), slug: "p", title: "P", category: "x", publishedAt: "2026-11-13T12:00:00Z", content: "<p>Oi</p>", cluster: "dashboards-e-bi" };
    const { root } = postPage(post, {});
    expect(root).toContain("Quer isso no seu negócio?");
    expect(root).toContain('<a href="https://servicos.marck0101.com.br/servicos/dashboard"');
  });

  it("200 do bot é cacheável no CDN por 1 h", async () => {
    const { vi } = await import("vitest");
    process.env.PRERENDER_SHELL_FILE = "index.html";
    const { default: handler, PRERENDER_CACHE_OK } = await import("./prerender");
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => [], text: async () => "[]" })));
    const headers = {};
    const res = { setHeader(k, v) { headers[k] = v; }, status() { return res; }, send() { return res; } };
    await handler({ query: { page: "privacidade" } }, res);
    vi.unstubAllGlobals();
    delete process.env.PRERENDER_SHELL_FILE;
    expect(PRERENDER_CACHE_OK).toBe("public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
    expect(headers["Cache-Control"]).toBe(PRERENDER_CACHE_OK);
  });
});

// OPS-01: FAQ da home e de /seasons vem da API (fonte única) com reserva embutida
describe("FAQ no prerender (fonte única na API)", () => {
  const API_FAQ = {
    blog: [{ question: "Pergunta da API?", answer: "Resposta da API." }],
    seasons: [{ question: "Season da API?", answer: "Resposta season." }],
  };

  const render = async (query, faqResponse) => {
    const { vi } = await import("vitest");
    const { default: handler } = await import("./prerender");
    const { readFileSync } = await import("node:fs");
    const shell = readFileSync("index.html", "utf8");
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      const json = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) });
      if (String(url).includes("/site/faq")) {
        if (faqResponse === "down") throw new Error("API fora");
        return json(faqResponse);
      }
      if (String(url).includes("/posts/published")) return json({ posts: [], total: 0 });
      if (String(url).includes("/api/")) return json([]);
      return { ok: true, status: 200, text: async () => shell, json: async () => ({}) };
    }));
    let body = "";
    const res = { setHeader() {}, status() { return res; }, send(b) { body = b; return res; }, end() { return res; } };
    await handler({ query }, res);
    vi.unstubAllGlobals();
    return body;
  };

  it("home: usa o FAQ da API no HTML, no schema FAQPage e no bloco de dados", async () => {
    const html = await render({}, API_FAQ);
    expect(html).toContain("Pergunta da API?");
    expect(html).toContain('"FAQPage"');
    expect(html).toContain('"siteFaq"');
    expect(html).not.toContain("Sobre o que é o blog do Marcos");
  });

  it("home: API fora do ar mantém o FAQ da reserva no HTML e no schema", async () => {
    const html = await render({}, "down");
    expect(html).toContain("Sobre o que é o blog do Marcos");
    expect(html).toContain('"FAQPage"');
    expect(html).not.toContain('"siteFaq"');
  });

  it("home: resposta fora do formato também cai na reserva", async () => {
    const html = await render({}, { blog: "x" });
    expect(html).toContain("Sobre o que é o blog do Marcos");
  });

  it("/seasons: usa o FAQ da API", async () => {
    const html = await render({ page: "seasons" }, API_FAQ);
    expect(html).toContain("Season da API?");
    expect(html).toContain("<h2>Por qual série começar</h2>");
    expect(html).toContain('"FAQPage"');
    expect(html).not.toContain("O que é uma season?");
  });

  it("/seasons: API fora do ar mantém a reserva", async () => {
    const html = await render({ page: "seasons" }, "down");
    expect(html).toContain("O que é uma season?");
    expect(html).toContain('"FAQPage"');
  });
});

describe("páginas órfãs: links no HTML do servidor", () => {
  const home = homePage({ posts: [], pinned: [] }, false, { blog: [] }).root;

  it("home linka /pre-diagnostico e todos os temas, inclusive seguranca-na-diretoria", () => {
    expect(home).toContain('href="/pre-diagnostico"');
    expect(home).toContain('href="/temas/seguranca-na-diretoria"');
    expect(home).toContain('href="/temas/dashboards-e-bi"');
    expect(home).not.toContain("utm_");
  });

  it("sobre linka /pre-diagnostico", () => {
    expect(aboutPage().root).toContain('href="/pre-diagnostico"');
  });
});

// Auditoria de indexação (02/12/2026): /sobre, /seasons, /temas/* e /pre-diagnostico
// tinham 1 ou 2 links internos no HTML bruto, porque o menu e o rodapé só existem no React
describe("navegação do blog no HTML que os bots leem", () => {
  const destinos = ["/blog", "/seasons", "/sobre", "/pre-diagnostico", ...TEMAS.map((t) => `/temas/${t.slug}`)];

  it("a lista cobre o blog, as seasons, o sobre, o pré-diagnóstico e todos os temas", () => {
    expect(SITE_NAV_LINKS.map((l) => l.href).sort()).toEqual([...destinos].sort());
  });

  it("post: a navegação fica visível no #root, sem UTM", () => {
    const { root } = postPage({ _id: "1", slug: "x", title: "X", category: "tecnologia", publishedAt: "2026-11-13T12:00:00Z", content: "<p>a</p>" });
    for (const d of destinos) expect(root).toContain(`href="${d}"`);
    expect(root).toContain('aria-label="Navegação do blog"');
    expect(root).not.toContain("utm_");
  });

  it("season com menos de 3 posts: noindex, follow e continua com os links; com 3, indexável", () => {
    const season = { slug: "midia-paga-na-pratica", title: "Mídia paga na prática" };
    const robots = (head) => head.match(/name="robots" content="([^"]+)"/)?.[1];
    const rasa = seasonPage({ season, posts: [{ slug: "p1", title: "P1" }, { slug: "p2", title: "P2" }] });
    expect(robots(rasa.head)).toBe("noindex, follow");
    expect(rasa.root).toContain('href="/blog/p1"');
    expect(rasa.root).toContain('href="/blog/p2"');
    const cheia = seasonPage({ season, posts: [{ slug: "p1", title: "P1" }, { slug: "p2", title: "P2" }, { slug: "p3", title: "P3" }] });
    expect(robots(cheia.head)).toMatch(/^index, follow/);
  });

  it("home, seasons, season, tema, sobre e pré-diagnóstico: texto e navegação visíveis no #root, fora do <noscript>", () => {
    const paginas = [
      homePage({ posts: [], pinned: [] }, false, { blog: [] }),
      seasonsIndexPage([{ slug: "ia-na-pratica", title: "IA na prática", episodes: 3 }], { seasons: [] }),
      seasonPage({ season: { slug: "ia-na-pratica", title: "IA na prática" }, posts: [] }),
      clusterPage({ cluster: { slug: "dashboards-e-bi", title: "Dashboards", description: "d" }, pillar: null, posts: [] }),
      aboutPage(),
      preDiagnosticoPage(),
    ];
    for (const { root, body } of paginas) {
      expect(root).toContain("<h1>");
      expect(root).not.toContain("<noscript>");
      expect(body).toBe("");
      for (const d of destinos) expect(root).toContain(`href="${d}"`);
    }
  });

  it("privacidade (noindex) não ganha a navegação", () => {
    expect(privacyPage().body).not.toContain('aria-label="Navegação do blog"');
  });
});

describe("preload da capa candidata a LCP", () => {
  const capa = "https://storage.googleapis.com/b/covers/1796384943358.webp";

  it("tema com pilar: preload da capa do pilar, com o sizes do <img> (PILLAR_SIZES)", () => {
    const { head } = clusterPage({
      cluster: { slug: "trafego-pago-medido", title: "Tráfego", description: "d" },
      pillar: { _id: "1", slug: "pilar", title: "Pilar", coverImage: capa },
      posts: [],
    });
    expect(head).toContain(`rel="preload" as="image" href="${capa}"`);
    expect(head).toContain('imagesizes="(min-width: 640px) 224px, 100vw"');
    expect(head).toContain("-800w.webp 800w");
    expect(head).toContain('fetchpriority="high"');
  });

  it("tema com pilar: a capa do pilar já aparece no HTML, com o mesmo srcset e sizes", () => {
    const { root } = clusterPage({
      cluster: { slug: "trafego-pago-medido", title: "Tráfego", description: "d" },
      pillar: { _id: "1", slug: "pilar", title: "Pilar", coverImage: capa, coverImageAlt: "Capa <x>" },
      posts: [],
    });
    expect(root).toContain(`<img src="${capa}"`);
    expect(root).toContain('sizes="(min-width: 640px) 224px, 100vw"');
    expect(root).toContain('alt="Capa &lt;x&gt;"');
    expect(root).not.toContain('loading="lazy"');
  });

  it("/blog sem filtro: a capa do 1º fixado já aparece no HTML; com filtro, não", () => {
    const home = { posts: [], pinned: [{ _id: "1", slug: "f", title: "F", coverImage: capa, coverImageAlt: "Capa" }] };
    expect(homePage(home, true, { blog: [] }).root).toContain(`<img src="${capa}"`);
    expect(homePage(home, false, { blog: [] }).root).not.toContain("<img");
  });

  it("/seasons: a capa da 1ª season já aparece no HTML", () => {
    const { root } = seasonsIndexPage([{ slug: "a", title: "A", episodes: 2, coverImage: capa }], { seasons: [] });
    expect(root).toContain(`<img src="${capa}"`);
  });

  it("tema sem pilar: sem preload (o LCP é texto)", () => {
    const { head } = clusterPage({ cluster: { slug: "x", title: "X", description: "d" }, pillar: null, posts: [{ _id: "2", slug: "s", title: "S", coverImage: capa }] });
    expect(head).not.toContain('rel="preload" as="image"');
  });

  it("/seasons: preload da capa da 1ª season, com o sizes da grade", () => {
    const { head } = seasonsIndexPage([{ slug: "a", title: "A", episodes: 2, coverImage: capa }, { slug: "b", title: "B", episodes: 1 }], { seasons: [] });
    expect(head).toContain(`rel="preload" as="image" href="${capa}"`);
    expect(head).toContain('imagesizes="(min-width: 1024px) 310px, (min-width: 640px) 50vw, 100vw"');
  });

  it("/seasons sem capa: sem preload", () => {
    const { head } = seasonsIndexPage([{ slug: "a", title: "A", episodes: 2 }], { seasons: [] });
    expect(head).not.toContain('rel="preload" as="image"');
  });
});

// T1 (23/12/2026): API lenta ou fora não pode sair como 200 com o título da home
describe("prerender: API lenta ou fora do ar", () => {
  const HOME_SHELL_TITLE = "<title data-prerender>Marcos Henrique Corrêa | Blog de marketing, tráfego e dev</title>";
  const post = { _id: "b".repeat(24), slug: "post-lento", title: "Post que demora", category: "tecnologia", publishedAt: "2026-12-01T12:00:00Z", content: "<p>Oi</p>" };
  const timeoutError = () => new DOMException("The operation was aborted due to timeout", "TimeoutError");
  const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });

  // main: lista de respostas da busca principal, uma por tentativa ("timeout", "rede", um número de status ou o corpo)
  const run = async (query, mainPath, main) => {
    const { vi } = await import("vitest");
    process.env.PRERENDER_SHELL_FILE = "index.html";
    const { default: handler } = await import("./prerender");
    const calls = [];
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      const u = String(url);
      if (u.includes(mainPath)) {
        const step = main[Math.min(calls.length, main.length - 1)];
        calls.push(u);
        if (step === "timeout") throw timeoutError();
        if (step === "rede") throw new TypeError("fetch failed");
        if (typeof step === "number") return json({ message: "erro" }, step);
        return json(step);
      }
      if (u.includes("/posts/published")) return json({ posts: [], total: 0 });
      return json([]);
    }));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const headers = {};
    let status = 0;
    let body = "";
    const res = { setHeader(k, v) { headers[k] = v; }, status(s) { status = s; return res; }, send(b) { body = b; return res; }, end() { return res; } };
    await handler({ query }, res);
    const warns = warn.mock.calls.map((c) => c.join(" "));
    warn.mockRestore();
    error.mockRestore();
    vi.unstubAllGlobals();
    delete process.env.PRERENDER_SHELL_FILE;
    return { status, headers, body, calls, warns };
  };

  const expectFalha503 = (r, rota, motivo) => {
    expect(r.status).toBe(503);
    expect(r.status).not.toBe(200);
    expect(r.headers["Retry-After"]).toBe("60");
    expect(r.headers["Cache-Control"]).toBe("no-store");
    expect(r.headers["Cache-Control"]).not.toContain("s-maxage");
    // HTML do app no corpo: o React abre e busca a página no navegador
    expect(r.body).toContain('<div id="root"></div>');
    expect(r.body).toMatch(/<script type="module" src="[^"]+"><\/script>/);
    expect(r.warns.some((w) => w.includes("[prerender] api_indisponivel") && w.includes(`motivo=${motivo}`) && w.includes(`rota=${rota}`))).toBe(true);
  };

  it("post: timeout na 1ª, sucesso na 2ª → 200 com o título do post", async () => {
    const r = await run({ slug: "post-lento" }, "/posts/slug/", ["timeout", post]);
    expect(r.calls).toHaveLength(2);
    expect(r.status).toBe(200);
    expect(r.body).toContain("<title data-prerender>Post que demora");
    expect(r.body).not.toContain(HOME_SHELL_TITLE);
    expect(r.warns.some((w) => w.includes("[prerender] nova tentativa motivo=timeout rota=/blog/post-lento"))).toBe(true);
  });

  it("post: timeout nas duas tentativas → 503", async () => {
    const r = await run({ slug: "post-lento" }, "/posts/slug/", ["timeout", "timeout"]);
    expect(r.calls).toHaveLength(2);
    expectFalha503(r, "/blog/post-lento", "timeout");
  });

  it("post: API fora do ar (erro de rede) → 503", async () => {
    const r = await run({ slug: "post-lento" }, "/posts/slug/", ["rede"]);
    expect(r.calls).toHaveLength(2);
    expectFalha503(r, "/blog/post-lento", "rede");
  });

  it("post: 5xx nas duas tentativas → 503", async () => {
    const r = await run({ slug: "post-lento" }, "/posts/slug/", [502]);
    expectFalha503(r, "/blog/post-lento", "http_5xx");
  });

  it("post: 404 real da API continua 404 (noindex, sem nova tentativa)", async () => {
    const r = await run({ slug: "nao-existe" }, "/posts/slug/", [404]);
    expect(r.calls).toHaveLength(1);
    expect(r.status).toBe(404);
    expect(r.body).toContain('name="robots" content="noindex"');
    expect(r.body).toContain("Post não encontrado");
    expect(r.headers["Cache-Control"]).toBe("public, max-age=0, s-maxage=60");
  });

  it("tema, season, /seasons e /blog com a API fora → 503", async () => {
    expectFalha503(await run({ cluster: "dashboards-e-bi" }, "/clusters/", ["rede"]), "/temas/dashboards-e-bi", "rede");
    expectFalha503(await run({ season: "s1" }, "/seasons/s1", ["timeout"]), "/seasons/s1", "timeout");
    expectFalha503(await run({ page: "seasons" }, "/api/seasons", ["rede"]), "/seasons", "rede");
    expectFalha503(await run({}, "/posts/published", ["timeout"]), "/blog", "timeout");
  });

  it("nenhuma URL de post sai com 200 e o título da home", async () => {
    const cenarios = [[post], ["timeout", post], ["timeout", "timeout"], ["rede"], [503], [404]];
    for (const main of cenarios) {
      const r = await run({ slug: "post-lento" }, "/posts/slug/", main);
      expect(r.status === 200 && r.body.includes(HOME_SHELL_TITLE)).toBe(false);
    }
  });

  it("as tentativas cabem no maxDuration da função, com folga", async () => {
    const { readFileSync } = await import("node:fs");
    const { API_ATTEMPTS_MS, API_OPTIONAL_TIMEOUT_MS } = await import("./prerender");
    const maxDuration = JSON.parse(readFileSync("vercel.json", "utf8")).functions["api/prerender.js"].maxDuration;
    expect(maxDuration).toBeLessThanOrEqual(60); // teto do plano Hobby
    const pior = API_ATTEMPTS_MS.reduce((a, b) => a + b, 0) + API_OPTIONAL_TIMEOUT_MS;
    expect(pior + 10_000).toBeLessThanOrEqual(maxDuration * 1000);
    // A 2ª tentativa cobre o cold start de ~11 s da API
    expect(API_ATTEMPTS_MS[1]).toBeGreaterThan(11_000);
  });
});
