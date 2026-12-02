import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../services/posts.service", () => ({ default: { engage: vi.fn() } }));
vi.mock("./analytics", () => ({ trackEvent: vi.fn() }));

import PostsService from "../services/posts.service";
import { trackEvent } from "./analytics";
import { SITE_URL } from "../seo/site";
import { SHARE_CHANNELS, networkUrl, recordShare, recordShareVisit, shareUrl, shareVisitChannel, utmSlug } from "./share";

describe("shareUrl (Padrão de UTM 1.2)", () => {
  const parse = (slug, channel, position) => {
    const url = new URL(shareUrl(slug, channel, position));
    return { url, p: Object.fromEntries(url.searchParams) };
  };

  it.each(["whatsapp", "linkedin", "x", "facebook", "telegram"])("%s: source=rede, medium=social", (channel) => {
    const { url, p } = parse("meu-post", channel, "topo");
    expect(`${url.origin}${url.pathname}`).toBe(`${SITE_URL}/blog/meu-post`);
    expect(p).toEqual({ utm_source: channel, utm_medium: "social", utm_campaign: "post-meu-post", utm_content: "topo" });
  });
  it("e-mail: source=email, medium=email", () => {
    const { p } = parse("meu-post", "email", "fim");
    expect(p).toMatchObject({ utm_source: "email", utm_medium: "email", utm_content: "fim" });
  });
  it("copiar link: source=copiar-link, medium=social", () => {
    const { p } = parse("meu-post", "copy", "topo");
    expect(p).toMatchObject({ utm_source: "copiar-link", utm_medium: "social" });
  });
  it("menu do celular: source=nativo", () => {
    expect(parse("meu-post", "native", "fim").p).toMatchObject({ utm_source: "nativo", utm_medium: "social" });
  });
  it("topo e fim; posição inválida ou ausente cai em topo", () => {
    expect(parse("s", "x", "topo").p.utm_content).toBe("topo");
    expect(parse("s", "x", "fim").p.utm_content).toBe("fim");
    expect(parse("s", "x", "rodape").p.utm_content).toBe("topo");
    expect(parse("s", "x").p.utm_content).toBe("topo");
  });
  it("campaign sem acento e em minúsculas", () => {
    expect(parse("Guia-de-Otimização", "x").p.utm_campaign).toBe("post-guia-de-otimizacao");
  });
  it("nunca usa o medium antigo share", () => {
    for (const c of Object.keys(SHARE_CHANNELS)) expect(shareUrl("s", c)).not.toContain("utm_medium=share");
  });
});

describe("utmSlug", () => {
  it("remove acento, minúsculas e hífens", () => {
    expect(utmSlug("Conversão & Atribuição!")).toBe("conversao-atribuicao");
  });
});

describe("shareVisitChannel", () => {
  it("lê links novos (social, email, copiar-link, nativo)", () => {
    expect(shareVisitChannel("p", "?utm_source=linkedin&utm_medium=social&utm_campaign=post-p&utm_content=fim")).toBe("linkedin");
    expect(shareVisitChannel("p", "?utm_source=email&utm_medium=email&utm_campaign=post-p")).toBe("email");
    expect(shareVisitChannel("p", "?utm_source=copiar-link&utm_medium=social&utm_campaign=post-p")).toBe("copy");
    expect(shareVisitChannel("p", "?utm_source=nativo&utm_medium=social&utm_campaign=post-p")).toBe("native");
  });
  it("mantém compatibilidade com utm_medium=share (links antigos)", () => {
    expect(shareVisitChannel("p", "?utm_source=whatsapp&utm_medium=share&utm_campaign=post-p")).toBe("whatsapp");
    expect(shareVisitChannel("p", "?utm_source=copy&utm_medium=share")).toBe("copy");
  });
  it("não confunde social de outra campanha com compartilhamento", () => {
    expect(shareVisitChannel("p", "?utm_source=linkedin&utm_medium=social&utm_campaign=outra")).toBeNull();
    expect(shareVisitChannel("p", "?utm_source=email&utm_medium=social&utm_campaign=post-p")).toBeNull();
  });
});

describe("networkUrl", () => {
  const data = { url: "https://x.com/p?a=1&b=2", title: "Olá & tchau" };
  const enc = encodeURIComponent;

  it("WhatsApp leva título + link no texto", () => {
    expect(networkUrl("whatsapp", data)).toBe(`https://wa.me/?text=${enc(`${data.title} ${data.url}`)}`);
  });
  it("LinkedIn, Facebook, X e Telegram codificam url e título", () => {
    expect(networkUrl("linkedin", data)).toBe(`https://www.linkedin.com/sharing/share-offsite/?url=${enc(data.url)}`);
    expect(networkUrl("facebook", data)).toBe(`https://www.facebook.com/sharer/sharer.php?u=${enc(data.url)}`);
    expect(networkUrl("x", data)).toBe(`https://x.com/intent/post?text=${enc(data.title)}&url=${enc(data.url)}`);
    expect(networkUrl("telegram", data)).toBe(`https://t.me/share/url?url=${enc(data.url)}&text=${enc(data.title)}`);
  });
  it("email vira mailto com assunto e corpo", () => {
    const mail = networkUrl("email", data);
    expect(mail.startsWith(`mailto:?subject=${enc(data.title)}&body=`)).toBe(true);
    expect(decodeURIComponent(mail)).toContain(data.url);
  });
  it("copy, native e desconhecido: sem página própria (null)", () => {
    expect(networkUrl("copy", data)).toBeNull();
    expect(networkUrl("native", data)).toBeNull();
    expect(networkUrl("nada", data)).toBeNull();
  });
});

describe("recordShare", () => {
  beforeEach(() => vi.clearAllMocks());

  it("conta na API e manda o evento share do GA4", () => {
    recordShare({ _id: "p1", slug: "s", category: "seo" }, "linkedin", "rodape");
    expect(PostsService.engage).toHaveBeenCalledWith("p1", "share", "linkedin");
    expect(trackEvent).toHaveBeenCalledWith("share", {
      method: "linkedin",
      content_type: "article",
      item_id: "s",
      post_category: "seo",
      link_location: "rodape",
    });
  });
  it("aceita post com id (sem _id) e local padrão 'post'", () => {
    recordShare({ id: "p2", slug: "s" }, "x");
    expect(PostsService.engage).toHaveBeenCalledWith("p2", "share", "x");
    expect(trackEvent.mock.calls[0][1].link_location).toBe("post");
  });
});

describe("recordShareVisit", () => {
  const post = { _id: "p1", slug: "meu-post" };
  const at = (search) => window.history.replaceState({}, "", `/blog/meu-post${search}`);

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });
  afterEach(() => at(""));

  it("chegou por link compartilhado: conta a visita com o canal", () => {
    at("?utm_source=WhatsApp&utm_medium=social&utm_campaign=post-meu-post&utm_content=topo");
    recordShareVisit(post);
    expect(PostsService.engage).toHaveBeenCalledWith("p1", "share_visit", "whatsapp");
  });

  it("link antigo (utm_medium=share) ainda conta", () => {
    at("?utm_source=WhatsApp&utm_medium=share");
    recordShareVisit(post);
    expect(PostsService.engage).toHaveBeenCalledWith("p1", "share_visit", "whatsapp");
  });

  it("conta uma vez por sessão e por post", () => {
    at("?utm_source=x&utm_medium=share");
    recordShareVisit(post);
    recordShareVisit(post);
    expect(PostsService.engage).toHaveBeenCalledTimes(1);
    recordShareVisit({ _id: "p2", slug: "outro" });
    expect(PostsService.engage).toHaveBeenCalledTimes(2);
  });

  it("ignora medium diferente, canal desconhecido ou sem UTM", () => {
    at("?utm_source=x&utm_medium=email");
    recordShareVisit(post);
    at("?utm_source=orkut&utm_medium=share");
    recordShareVisit(post);
    at("");
    recordShareVisit(post);
    expect(PostsService.engage).not.toHaveBeenCalled();
  });

  it("todo canal oferecido na tela é aceito na visita", () => {
    for (const channel of Object.keys(SHARE_CHANNELS)) {
      sessionStorage.clear();
      at(`?utm_source=${channel}&utm_medium=share`);
      recordShareVisit(post);
    }
    expect(PostsService.engage).toHaveBeenCalledTimes(Object.keys(SHARE_CHANNELS).length);
  });
});
