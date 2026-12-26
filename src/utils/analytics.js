// Ferramentas de análise do blog público: Microsoft Clarity (mapas de calor e
// gravações), Google Analytics 4 e Meta Pixel. Só rodam no domínio de produção, fora do
// /admin e só depois que o visitante clicou em Aceitar no banner de cookies.
import { aiSource, getAttribution } from "./attribution";
import { readConsent, revokeConsent, writeConsent } from "./consentimentoUnico";

const CLARITY_ID = "yv1fb9k675";
const GA_ID = "G-YMX46P4H2P";
const PIXEL_ID = "1042435387262327";
const PROD_HOSTS = ["blog.marck0101.com.br"];

// GTM único (docs/OPERACAO.md, "Medição pelo GTM único"). Lido na hora, não no import, para
// os testes poderem trocar a variável. ID ausente ou fora do formato = trata como ausente.
export const GTM_ID_RE = /^GTM-[A-Z0-9]+$/;
export const gtmId = () => {
  const id = import.meta.env.VITE_GTM_ID;
  return typeof id === "string" && GTM_ID_RE.test(id) ? id : null;
};

export const CONSENT_EVENT = "cookie-consent";

const isProdHost = () => PROD_HOSTS.includes(window.location.hostname);

export const CONSENT_KEY = "cookiesAccepted";
// Reabre o banner (botão "Preferências de cookies" no rodapé)
export const PREFERENCES_EVENT = "cookie-preferences";

// Aceite único dos quatro sites (cookie m0101_consent em .marck0101.com.br, ver
// src/utils/consentimentoUnico.js e docs/OPERACAO.md). Desligado por padrão: só com
// VITE_CONSENT_SHARED=1 no build. Lido na hora, não no import, para os testes trocarem.
export const consentShared = () => import.meta.env.VITE_CONSENT_SHARED === "1";

// LGPD: só "all" (clicou em Aceitar) libera. Sem resposta, "essential" ou sem
// localStorage = GA4, Clarity e Pixel não carregam e nenhuma requisição sai para eles.
// Aceite único ligado: só o cookie novo com análise=sim libera; a chave antiga não conta.
export const analyticsAllowed = () => {
  if (consentShared()) return readConsent()?.analytics === true;
  try {
    return localStorage.getItem(CONSENT_KEY) === "all";
  } catch {
    return false;
  }
};

// Anúncios (Pixel da Meta). Hoje vão junto com o "Aceitar". Com o aceite único, nunca:
// o aceite libera só análise até o Marcos decidir (D2).
export const adsAllowed = () => !consentShared() && analyticsAllowed();

/** O visitante já respondeu ao banner? (sem resposta = banner aberto) */
export function consentAnswered() {
  if (consentShared()) return readConsent() !== null;
  try {
    return Boolean(localStorage.getItem(CONSENT_KEY));
  } catch {
    return false;
  }
}

/** Grava a resposta do banner: "all" (Aceitar) ou "essential" (Recusar) e avisa as análises. */
export function saveConsentChoice(level) {
  if (consentShared()) {
    if (level === "all") writeConsent({ analytics: true });
    else revokeConsent();
  } else {
    try {
      localStorage.setItem(CONSENT_KEY, level);
    } catch {
      /* sem localStorage: vale só nesta visita */
    }
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function openCookiePreferences() {
  window.dispatchEvent(new Event(PREFERENCES_EVENT));
}

// Navegador do autor não entra nas métricas (filtro por IP não pega celular nem
// rede móvel): marcado ao entrar no painel (indicador "user" do AuthContext) ou
// abrindo qualquer página com ?notrack=1 — útil no celular. ?notrack=0 desfaz.
const OPTOUT_KEY = "analytics-optout";

export const isAuthorBrowser = () => {
  try {
    const param = new URLSearchParams(window.location.search).get("notrack");
    if (param === "1" || localStorage.getItem("user")) localStorage.setItem(OPTOUT_KEY, "1");
    else if (param === "0") localStorage.removeItem(OPTOUT_KEY);
    return localStorage.getItem(OPTOUT_KEY) === "1";
  } catch {
    return false;
  }
};

/* ================= CLARITY ================= */

let clarityLoaded = false;
let clarityRunning = false;

function loadClarity() {
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, "clarity", "script", CLARITY_ID);
  clarityLoaded = true;
  clarityRunning = true;
}

function syncClarity(enabled) {
  if (enabled && !clarityLoaded) return loadClarity();
  if (enabled && !clarityRunning) {
    window.clarity("start");
    clarityRunning = true;
  } else if (!enabled && clarityRunning) {
    window.clarity("stop");
    clarityRunning = false;
  }
}

/* ================= GOOGLE ANALYTICS 4 ================= */

let gaLoaded = false;
// Fila de eventos do GA4 enquanto ele não carregou: com o carregamento adiado (até 3 s
// ou a primeira interação), eventos do primeiro render, como experiment_impression,
// se perderiam. Só entra na fila quem já aceitou os cookies, no domínio de produção e
// fora das páginas privadas; limite de 50 para não crescer sem fim.
const pendingGA = [];
const PENDING_MAX = 50;

function loadGA() {
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  // Aceite único: Consent Mode antes do config, com anúncios negados e só análise liberada
  if (consentShared()) window.gtag("consent", "default", consentState(true));
  window.gtag("js", new Date());
  // page_view da primeira página; as navegações seguintes do React Router são
  // contadas pela medição otimizada do GA4 (mudanças no histórico do navegador)
  window.gtag("config", GA_ID);
  gaLoaded = true;
  // Eventos que chegaram antes do GA4 carregar (carregamento adiado, ver abaixo)
  pendingGA.splice(0).forEach(([n, p]) => window.gtag("event", n, p));
}

function syncGA(enabled) {
  // Flag oficial de opt-out do gtag: checada a cada evento, então desligar
  // ao entrar no /admin (ou ao recusar cookies) impede o envio dali em diante
  window[`ga-disable-${GA_ID}`] = !enabled;
  if (enabled && !gaLoaded) loadGA();
}

/* ================= META PIXEL ================= */

let pixelLoaded = false;
let lastPixelPath = null;

function loadPixel() {
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js');
  // PageView manual a cada rota (abaixo): o rastreio automático de histórico
  // do pixel dispararia antes de sabermos que a rota nova é do /admin
  window.fbq.disablePushState = true;
  window.fbq("init", PIXEL_ID);
  pixelLoaded = true;
}

function syncPixel(enabled, pathname) {
  if (!enabled) {
    if (pixelLoaded) window.fbq("consent", "revoke");
    lastPixelPath = null; // ao voltar para o blog conta um PageView novo
    return;
  }
  if (!pixelLoaded) loadPixel();
  else window.fbq("consent", "grant");
  // Um PageView por rota (o efeito também roda quando o visitante responde ao banner)
  if (lastPixelPath !== pathname) {
    window.fbq("track", "PageView");
    lastPixelPath = pathname;
  }
}

/* ================= GOOGLE TAG MANAGER (contêiner único) ================= */

// Com VITE_GTM_ID válido, só o GTM carrega aqui; GA4, Clarity e Pixel passam a ser tags do
// contêiner. Consent Mode v2: tudo negado por padrão antes do gtm.js; o aceite libera só
// analytics_storage (anúncios continuam negados, decisão do Marcos); recusa/revogação nega de novo.
let gtmLoaded = false;
let gtmEnabled = false;

function gtagCmd() {
  window.dataLayer = window.dataLayer || [];
  // O GTM só reconhece o objeto `arguments`, não um array
  window.dataLayer.push(arguments);
}

const consentState = (analytics) => ({
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: analytics ? "granted" : "denied",
});

function loadGtm(id) {
  gtagCmd("consent", "default", { ...consentState(false), wait_for_update: 500 });
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
  document.head.appendChild(script);
  gtmLoaded = true;
}

// Fila do Clarity no modo GTM: a tag do Clarity no contêiner usa o snippet oficial
// (`c[a] = c[a] || function…`), que reaproveita esta fila. Assim ai_source, contexto da
// página e eventos do primeiro render não se perdem enquanto a tag não carregou. Se a tag
// não disparar (sem consentimento), a fila fica só na memória e nada é enviado.
function clarityQueue() {
  window.clarity =
    window.clarity ||
    function clarity() {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
}

function syncGtm(id, enabled) {
  if (enabled) clarityQueue();
  if (enabled && !gtmLoaded) loadGtm(id);
  if (enabled !== gtmEnabled && (gtmLoaded || enabled)) {
    gtagCmd("consent", "update", consentState(enabled));
  }
  gtmEnabled = enabled;
  if (enabled) pendingGA.splice(0).forEach(([n, p]) => window.dataLayer.push({ event: n, ...p }));
}

/* ================= CARREGAMENTO ADIADO ================= */

// GA4 + Pixel + Clarity somam ~400 KB e, baixados junto com a página, disputam a
// rede com a capa do LCP no celular. Só entram na primeira interação ou 3 s
// depois do load, o que vier antes (em rede rápida o load sai antes do próprio
// LCP, então "logo após o load" não bastava). O GA4 manda o page_view ao
// carregar; LCP/CLS do web-vitals vêm de entradas "buffered", então nada se
// perde por começar depois. Custo: visita de menos de ~3 s sem nenhum toque
// não é registrada.
const LOAD_DELAY = 3000;
let pageReady = false;
let pendingPath = null;

function whenPageReady(run) {
  const events = ["pointerdown", "keydown", "scroll", "touchstart"];
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    events.forEach((e) => window.removeEventListener(e, go, true));
    run();
  };
  events.forEach((e) => window.addEventListener(e, go, { capture: true, passive: true, once: true }));
  const later = () => setTimeout(go, LOAD_DELAY);
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}

/** Liga/desliga as ferramentas conforme a rota atual e o consentimento. */
export function syncAnalytics(pathname) {
  if (!isProdHost()) return;
  if (!pageReady) {
    if (pendingPath === null) {
      whenPageReady(() => {
        pageReady = true;
        applyAnalytics(pendingPath);
      });
    }
    pendingPath = pathname; // vale a rota em que o visitante estiver ao liberar
    return;
  }
  applyAnalytics(pathname);
}

// Páginas que nunca são medidas/gravadas: o admin mostra emails de assinantes;
// o cancelamento de inscrição trabalha com o token secreto do assinante
export const PRIVATE_PATHS = ["/admin", "/cancelar-inscricao"];
export const isPrivatePath = (pathname) => PRIVATE_PATHS.some((p) => pathname.startsWith(p));

function applyAnalytics(pathname) {
  const enabled = !isPrivatePath(pathname) && analyticsAllowed() && !isAuthorBrowser();

  const gtm = gtmId();
  if (gtm) {
    syncGtm(gtm, enabled);
  } else {
    syncClarity(enabled);
    syncGA(enabled);
    syncPixel(enabled && adsAllowed(), pathname);
  }
  if (enabled) {
    startWebVitals();
    trackAiReferral();
  }
}

/* ================= TRÁFEGO DE ASSISTENTES DE IA ================= */

// Visita vinda do ChatGPT, Perplexity, Claude etc. muitas vezes chega sem referrer
// e cai em "Direct" no GA4. Quando dá para identificar, a sessão ganha um evento
// ai_referral (uma vez por sessão) e a tag ai_source no Clarity. No GA4, registrar
// ai_source e landing_path como dimensões personalizadas (escopo evento).
const AI_SENT_KEY = "ai-referral-sent";
let aiChecked = false;

function trackAiReferral() {
  if (aiChecked) return;
  aiChecked = true;
  const attribution = getAttribution();
  const source = aiSource(attribution);
  if (!source) return;
  if (clarityActive()) window.clarity("set", "ai_source", source);
  try {
    if (sessionStorage.getItem(AI_SENT_KEY)) return;
    sessionStorage.setItem(AI_SENT_KEY, "1");
  } catch {
    /* sem sessionStorage: manda mesmo assim */
  }
  trackEvent("ai_referral", { ai_source: source, landing_path: attribution.landingPath || "" });
}

/* ================= EVENTOS ================= */

const gaActive = () => gaLoaded && !window[`ga-disable-${GA_ID}`];
// Medição ativa por qualquer caminho (GTM ou gtag direto)
const measureActive = () => (gtmId() ? gtmLoaded && gtmEnabled : gaActive());
// Clarity ativo: direto (carregado aqui) ou, no GTM, a fila/tag do contêiner
const clarityActive = () =>
  gtmId() ? measureActive() && typeof window.clarity === "function" : clarityRunning;

/**
 * Envia um evento para as três ferramentas ativas:
 * - GA4: `name` com `params` (marque os de conversão como "evento-chave" no GA4)
 * - Clarity: `name` como evento, para filtrar gravações e montar funis
 * - Pixel: só se `pixel` for informado (evento padrão da Meta, ex.: "Lead")
 */
const canQueueGA = () =>
  isProdHost() && analyticsAllowed() && !isPrivatePath(window.location.pathname) && !isAuthorBrowser();

/** Só para testes: eventos na fila do GA4 */
export const _pendingGA = () => pendingGA.slice();

export function trackEvent(name, params = {}, { pixel, pixelParams } = {}) {
  if (gtmId()) {
    // GTM: o evento vai para o dataLayer com o mesmo nome e parâmetros do gtag('event')
    if (measureActive()) {
      window.dataLayer.push({ event: name, ...params });
      if (clarityActive()) window.clarity("event", name);
    } else if (!gtmLoaded && canQueueGA() && pendingGA.length < PENDING_MAX) pendingGA.push([name, params]);
    return;
  }
  if (gaActive()) window.gtag("event", name, params);
  else if (!gaLoaded && canQueueGA()) {
    if (pendingGA.length < PENDING_MAX) pendingGA.push([name, params]);
  }
  if (clarityRunning) window.clarity("event", name);
  if (pixel && pixelLoaded && lastPixelPath) window.fbq("track", pixel, pixelParams ?? {});
}

// Link de contato (WhatsApp/email) → nome do método para o evento "contact"
export function contactMethod(href = "") {
  if (/^mailto:/i.test(href)) return "email";
  if (/wa\.me|api\.whatsapp\.com/i.test(href)) return "whatsapp";
  return null;
}

/**
 * Contexto da página para segmentar gravações do Clarity
 * (ex.: { page_type: "post", post_category: "trafego" }).
 */
export function setPageContext(tags) {
  if (!clarityActive()) return;
  Object.entries(tags).forEach(([key, value]) => {
    if (value) window.clarity("set", key, String(value));
  });
}

/* ================= CORE WEB VITALS ================= */

let vitalsStarted = false;

// LCP, INP e CLS reais dos visitantes vão para o GA4 (eventos com o nome da
// métrica), complementando o relatório de Core Web Vitals do Search Console
async function startWebVitals() {
  if (vitalsStarted) return;
  vitalsStarted = true;
  const { onCLS, onINP, onLCP, onFCP, onTTFB } = await import("web-vitals");
  const send = ({ name, value, rating, id, navigationType }) => {
    if (!measureActive()) return;
    const params = {
      value: Math.round(name === "CLS" ? value * 1000 : value),
      metric_value: value,
      metric_rating: rating, // good | needs-improvement | poor
      metric_id: id,
      navigation_type: navigationType,
      non_interaction: true,
    };
    if (gtmId()) window.dataLayer.push({ event: name, ...params });
    else window.gtag("event", name, params);
  };
  onLCP(send);
  onINP(send);
  onCLS(send);
  onFCP(send);
  onTTFB(send);
}
