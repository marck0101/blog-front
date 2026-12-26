import { describe, expect, it } from "vitest";
import {
  CONSENT_COOKIE,
  consentCookieAttrs,
  parseConsent,
  readConsent,
  revokeConsent,
  serializeConsent,
  writeConsent,
} from "./consentimentoUnico";

// Mesmos casos nos quatro repositórios (blog, site principal, catálogo e LP): se um falhar
// aqui e passar lá, o formato divergiu.
const NOW = new Date("2026-12-25T15:00:00Z");
const fakeDoc = () => {
  const sets = [];
  return { sets, set cookie(v) { sets.push(v); }, get cookie() { return ""; } };
};
const prod = { hostname: "blog.marck0101.com.br", protocol: "https:" };

describe("aceite único: formato v1", () => {
  it("grava versão, data e finalidades; anúncios sempre d0", () => {
    expect(serializeConsent({ analytics: true }, NOW)).toBe("v1|2026-12-25|a1d0");
    expect(serializeConsent({ analytics: false }, NOW)).toBe("v1|2026-12-25|a0d0");
  });

  it("lê o que grava", () => {
    expect(parseConsent("v1|2026-12-25|a1d0", NOW)).toEqual({ analytics: true, ads: false, date: "2026-12-25" });
    expect(parseConsent("v1|2026-12-25|a0d0", NOW)).toEqual({ analytics: false, ads: false, date: "2026-12-25" });
    expect(parseConsent("v1|2026-12-25|a1", NOW)).toEqual({ analytics: true, ads: false, date: "2026-12-25" });
  });

  it.each([
    ["vazio", ""],
    ["outra versão", "v2|2026-12-25|a1d0"],
    ["sem finalidades", "v1|2026-12-25|"],
    ["data inválida", "v1|2026-13-40|a1d0"],
    ["data no futuro", "v1|2027-01-10|a1d0"],
    ["mais de 180 dias", "v1|2026-06-20|a1d0"],
    ["lixo", "all"],
    ["JSON antigo", '{"medicao":true,"em":1766000000000}'],
    ["finalidade malformada", "v1|2026-12-25|a1x"],
  ])("%s = sem resposta", (_, raw) => {
    expect(parseConsent(raw, NOW)).toBeNull();
  });

  it("acha o cookie no meio dos outros", () => {
    const c = readConsent(`_ga=GA1.1.1.2; ${CONSENT_COOKIE}=v1|2026-12-20|a1d0; outro=1`, NOW);
    expect(c).toEqual({ analytics: true, ads: false, date: "2026-12-20" });
    expect(readConsent("_ga=GA1.1.1.2", NOW)).toBeNull();
    expect(readConsent("", NOW)).toBeNull();
  });

  it("com dois cookies (host e domínio) vale o mais recente; no empate, o 'não'", () => {
    expect(readConsent(`${CONSENT_COOKIE}=v1|2026-12-01|a1d0; ${CONSENT_COOKIE}=v1|2026-12-20|a0d0`, NOW).analytics).toBe(false);
    expect(readConsent(`${CONSENT_COOKIE}=v1|2026-12-20|a1d0; ${CONSENT_COOKIE}=v1|2026-12-01|a0d0`, NOW).analytics).toBe(true);
    expect(readConsent(`${CONSENT_COOKIE}=v1|2026-12-20|a1d0; ${CONSENT_COOKIE}=v1|2026-12-20|a0d0`, NOW).analytics).toBe(false);
  });

  it("no domínio de produção: Domain=.marck0101.com.br, Path=/, 180 dias, Lax, Secure", () => {
    const doc = fakeDoc();
    writeConsent({ analytics: true }, { doc, loc: prod, now: NOW });
    expect(doc.sets).toEqual([
      "m0101_consent=v1|2026-12-25|a1d0; Path=/; Max-Age=15552000; SameSite=Lax; Domain=.marck0101.com.br; Secure",
    ]);
    for (const hostname of ["marck0101.com.br", "www.marck0101.com.br", "servicos.marck0101.com.br", "lp.marck0101.com.br"]) {
      expect(consentCookieAttrs(hostname, "https:")).toContain("; Domain=.marck0101.com.br");
    }
  });

  it("fora do domínio (localhost, prévia, imitação) o cookie fica só no host", () => {
    for (const hostname of ["localhost", "catalog0101-git-x.vercel.app", "marck0101.com.br.evil.com", "evilmarck0101.com.br"]) {
      expect(consentCookieAttrs(hostname, "https:")).not.toContain("Domain=");
    }
    expect(consentCookieAttrs("localhost", "http:")).not.toContain("Secure");
  });

  it("revogar grava análise 'não' (o cookie continua, o banner não volta)", () => {
    const doc = fakeDoc();
    expect(revokeConsent({ doc, loc: prod, now: NOW })).toEqual({ analytics: false, ads: false, date: "2026-12-25" });
    expect(doc.sets[0]).toMatch(/^m0101_consent=v1\|2026-12-25\|a0d0; /);
  });

  it("anúncios: d1 é lido, mas a gravação v1 nunca concede", () => {
    expect(parseConsent("v1|2026-12-25|a1d1", NOW).ads).toBe(true);
    const doc = fakeDoc();
    writeConsent({ analytics: true, ads: true }, { doc, loc: prod, now: NOW });
    expect(doc.sets[0]).toContain("|a1d0;");
  });

  it("cookie bloqueado não quebra", () => {
    const doc = { set cookie(_) { throw new Error("bloqueado"); } };
    expect(() => writeConsent({ analytics: true }, { doc, loc: prod, now: NOW })).not.toThrow();
  });
});
