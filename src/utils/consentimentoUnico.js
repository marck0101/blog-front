// Aceite único de cookies dos quatro sites marck0101 (formato v1).
//
// A MESMA função existe, com o mesmo comportamento e os mesmos testes, em:
//   blog-front          src/utils/consentimentoUnico.js
//   catalog0101         src/lib/consentimentoUnico.ts
//   personal-portfolio  public/index.html (bloco "Aceite único", ES5) + src/utils/consentimentoUnico.js
//   LP-marketing        js/consent.js (bloco "Aceite único", ES5)
// Mudou o formato? Mude nos quatro e suba a versão (v2): cookie de versão desconhecida = sem resposta.
//
// Cookie: m0101_consent=v1|AAAA-MM-DD|a1d0
//   Domain=.marck0101.com.br (vale para marck0101.com.br, www., blog., servicos. e lp.), Path=/,
//   Max-Age de 180 dias, SameSite=Lax, Secure (em https).
//   v1          versão do formato
//   AAAA-MM-DD  data da escolha (UTC). Escolha com mais de 180 dias = sem resposta (o banner volta).
//   a1 / a0     análise (GA4, Clarity): sim / não
//   d1 / d0     anúncios: reservado. Na v1 os sites gravam sempre d0 e IGNORAM d1 (só análise, D2).
// Fora de *.marck0101.com.br (localhost, prévias) o cookie fica só no próprio host, sem Domain.

export const CONSENT_COOKIE = "m0101_consent";
export const CONSENT_VERSION = "v1";
export const CONSENT_DOMAIN = ".marck0101.com.br";
export const CONSENT_MAX_AGE_S = 180 * 24 * 60 * 60;

const DIA_MS = 24 * 60 * 60 * 1000;
const ymd = (d) => d.toISOString().slice(0, 10);

/** "v1|2026-12-25|a1d0" -> { analytics, ads, date } ou null (ausente, malformado, outra versão, vencido) */
export function parseConsent(raw, now = new Date()) {
  if (typeof raw !== "string") return null;
  const partes = raw.split("|");
  if (partes.length !== 3 || partes[0] !== CONSENT_VERSION) return null;
  const [, date, fins] = partes;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const quando = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(quando) || ymd(new Date(quando)) !== date) return null;
  const idade = now.getTime() - quando;
  if (idade < -DIA_MS || idade > CONSENT_MAX_AGE_S * 1000) return null;
  if (!/^([a-z][01])+$/.test(fins)) return null;
  const pares = fins.match(/../g);
  return { analytics: pares.includes("a1"), ads: pares.includes("d1"), date };
}

export function serializeConsent({ analytics, ads = false }, now = new Date()) {
  return `${CONSENT_VERSION}|${ymd(now)}|a${analytics ? 1 : 0}d${ads ? 1 : 0}`;
}

/**
 * Lê o aceite de `document.cookie`. Se houver mais de um m0101_consent (um do host e outro do
 * domínio), vale o mais recente; no empate, o que diz "não".
 */
export function readConsent(cookieString = globalThis.document?.cookie ?? "", now = new Date()) {
  let melhor = null;
  for (const par of String(cookieString).split(";")) {
    const i = par.indexOf("=");
    if (i < 0 || par.slice(0, i).trim() !== CONSENT_COOKIE) continue;
    const c = parseConsent(par.slice(i + 1).trim(), now);
    if (!c) continue;
    if (!melhor || c.date > melhor.date || (c.date === melhor.date && !c.analytics)) melhor = c;
  }
  return melhor;
}

/** Atributos do cookie para este endereço. */
export function consentCookieAttrs(hostname, protocol) {
  const noDominio = hostname === "marck0101.com.br" || String(hostname).endsWith(".marck0101.com.br");
  return (
    `; Path=/; Max-Age=${CONSENT_MAX_AGE_S}; SameSite=Lax` +
    (noDominio ? `; Domain=${CONSENT_DOMAIN}` : "") +
    (protocol === "https:" ? "; Secure" : "")
  );
}

/** Grava a escolha (vale para os quatro sites). Na v1, anúncios sempre "não". Devolve o que gravou. */
export function writeConsent({ analytics }, { doc = globalThis.document, loc = globalThis.location, now = new Date() } = {}) {
  const valor = serializeConsent({ analytics: Boolean(analytics), ads: false }, now);
  try {
    doc.cookie = `${CONSENT_COOKIE}=${valor}${consentCookieAttrs(loc?.hostname, loc?.protocol)}`;
  } catch {
    /* cookie bloqueado: a escolha vale só nesta página */
  }
  return parseConsent(valor, now);
}

/** Revogar = gravar análise "não" (o cookie continua existindo, para o banner não voltar). */
export function revokeConsent(opts) {
  return writeConsent({ analytics: false }, opts);
}
