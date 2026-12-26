import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { audienceLabel, campaignAudienceLabel, campaignStatus, campaignStatusKey } from "../campaignAudience";
import { articleUrlFor, linkedinArticleUrl } from "../linkedin";
import { postReadingMinutes, readingMinutes } from "../readingTime";
import { slugFromTitle } from "../slug";

// (jsdom não resolve import.meta.url como arquivo: usa o diretório do teste)
const load = (name) => JSON.parse(readFileSync(join(import.meta.dirname, name), "utf8"));
const slugCases = load("slug-cases.json");
const regrasCases = load("regras-cases.json");

// DUP-05: o backend calcula e devolve; o front guarda uma cópia só para o que precisa
// antes de salvar (prévia do slug e do link do LinkedIn) e como reserva durante o deploy.
// Estes JSON são IDÊNTICOS aos de tests/contracts/ do blog-backend (mesmo hash). Mudou um
// caso: copie o arquivo para o outro repositório e atualize os dois hashes.
// (O hash é do JSON normalizado: não muda com CRLF/LF do Git no Windows.)
const SLUG_CASES_HASH = "9f2b3e7f23314a95f27436886aecd83635e4bd4a343528e9b7aede9af6ab7203";
const REGRAS_CASES_HASH = "a25c46d65c0ae7b2dff5131bfc4c36107f50deda3fd264e09dd47f18048d7219";
const hashOf = (obj) => createHash("sha256").update(JSON.stringify(obj)).digest("hex");

describe("contrato front × back (DUP-05)", () => {
  it("slug: cada título gera o slug gravado no arquivo", () => {
    for (const { title, slug } of slugCases.slug) expect(slugFromTitle(title), JSON.stringify(title)).toBe(slug);
  });

  it("link do LinkedIn: cada slug gera a URL com UTM gravada no arquivo", () => {
    for (const { slug, url } of slugCases.linkedinUrl) expect(linkedinArticleUrl(slug), slug).toBe(url);
  });

  it("link do LinkedIn no Padrão de UTM 1.2: comentario-fixado e campaign com até 100 caracteres", () => {
    const curto = new URL(linkedinArticleUrl("meu-artigo")).searchParams;
    expect(curto.get("utm_content")).toBe("comentario-fixado");
    expect(curto.get("utm_campaign")).toBe("post-meu-artigo");

    const slug = "z".repeat(120);
    const campaign = new URL(linkedinArticleUrl(slug)).searchParams.get("utm_campaign");
    expect(campaign).toBe(`post-${slug}`.slice(0, 100));
    expect(campaign).toHaveLength(100);
    // 95 caracteres (cabia em 100, era cortado em 80): agora vai inteiro
    expect(new URL(linkedinArticleUrl("a".repeat(90))).searchParams.get("utm_campaign")).toBe(`post-${"a".repeat(90)}`);
  });

  it("tempo de leitura: cada HTML gera os minutos gravados no arquivo", () => {
    for (const { html, minutes } of regrasCases.readingMinutes) expect(readingMinutes(html), html.slice(0, 30)).toBe(minutes);
  });

  it("situação do envio: cada caso gera a chave gravada no arquivo", () => {
    for (const { status, stats, key } of regrasCases.statusKey) {
      expect(campaignStatusKey({ status, stats }), `${status} ${JSON.stringify(stats)}`).toBe(key);
    }
  });

  it("rótulo do público: cada caso gera o texto gravado no arquivo", () => {
    for (const { audience, label } of regrasCases.audienceLabel) expect(audienceLabel(audience), JSON.stringify(audience)).toBe(label);
  });

  it("hash dos arquivos de casos bate com o pinado (o backend tem o mesmo)", () => {
    expect(hashOf(slugCases)).toBe(SLUG_CASES_HASH);
    expect(hashOf(regrasCases)).toBe(REGRAS_CASES_HASH);
  });
});

describe("o front usa o que a API devolve e só calcula se faltar", () => {
  it("situação do envio: statusKey da API vence a conta local", () => {
    const campaign = { status: "sent", stats: { sent: 1, failed: 0 }, statusKey: "partial" };
    expect(campaignStatus(campaign)).toBe("partial");
    expect(campaignStatus({ status: "sent", stats: { sent: 3, failed: 1 } })).toBe("partial");
  });

  it("rótulo do público: audienceLabel da API vence a conta local", () => {
    const campaign = { audience: { type: "all" }, audienceLabel: "Texto da API" };
    expect(campaignAudienceLabel(campaign)).toBe("Texto da API");
    expect(campaignAudienceLabel({ audience: { type: "all", excludeMembers: true } })).toBe("Todos os assinantes (exceto membros)");
  });

  it("tempo de leitura: readingMinutes da API vence; sem ele, conta o conteúdo", () => {
    expect(postReadingMinutes({ readingMinutes: 7, content: "<p>curto</p>" })).toBe(7);
    expect(postReadingMinutes({ content: `<p>${"palavra ".repeat(450)}</p>` })).toBe(2);
  });

  it("link do LinkedIn: usa o da API só se o slug ainda é o salvo", () => {
    const saved = { slug: "meu-post", url: "https://exemplo.test/da-api" };
    expect(articleUrlFor("meu-post", saved)).toBe("https://exemplo.test/da-api");
    expect(articleUrlFor("slug-novo", saved)).toBe(linkedinArticleUrl("slug-novo"));
    expect(articleUrlFor("meu-post", null)).toBe(linkedinArticleUrl("meu-post"));
    expect(articleUrlFor("", saved)).toBe("");
  });
});
