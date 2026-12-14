import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Carregamento adiado e liga/desliga de GA4, Clarity e Pixel conforme rota e
// consentimento. Os scripts de fora entram no DOM, mas o jsdom não os baixa:
// os testes olham as filas (dataLayer, clarity.q, fbq.queue).

const vitals = vi.hoisted(() => ({ callbacks: {} }));
vi.mock("web-vitals", () => {
  const on = (name) => (cb) => {
    vitals.callbacks[name] = cb;
  };
  return { onCLS: on("CLS"), onINP: on("INP"), onLCP: on("LCP"), onFCP: on("FCP"), onTTFB: on("TTFB") };
});

const GA_ID = "G-YMX46P4H2P";
let location;
const goTo = (pathname, search = "") => Object.assign(location, { pathname, search });

let analytics;
async function load({ host = "blog.marck0101.com.br", consent = "all" } = {}) {
  location = { hostname: host, pathname: "/blog", search: "", href: "" };
  vi.spyOn(window, "location", "get").mockReturnValue(location);
  if (consent) localStorage.setItem("cookiesAccepted", consent);
  vi.resetModules();
  analytics = await import("./analytics");
  return analytics;
}

const gaCalls = () => (window.dataLayer || []).map((args) => Array.from(args));
const gaEvents = (name) => gaCalls().filter(([kind, n]) => kind === "event" && n === name);
const clarityCalls = () => (window.clarity?.q || []).map((args) => Array.from(args));
const pixelCalls = () => (window.fbq?.queue || []).map((args) => Array.from(args));
const flush = async () => {
  await vi.dynamicImportSettled();
  await Promise.resolve();
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  sessionStorage.clear();
  for (const k of ["clarity", "gtag", "dataLayer", "fbq", "_fbq", `ga-disable-${GA_ID}`]) delete window[k];
  vitals.callbacks = {};
  document.head.innerHTML = '<script id="primeiro"></script>';
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("syncAnalytics: carregamento adiado", () => {
  it("fora do domínio de produção nada carrega", async () => {
    const { syncAnalytics } = await load({ host: "localhost" });
    syncAnalytics("/blog");
    vi.advanceTimersByTime(5000);
    expect(window.gtag).toBeUndefined();
    expect(window.clarity).toBeUndefined();
    expect(window.fbq).toBeUndefined();
  });

  it("só carrega 3 s depois do load, na rota em que o visitante estiver", async () => {
    const { syncAnalytics } = await load();
    syncAnalytics("/blog");
    syncAnalytics("/blog/post-a");
    vi.advanceTimersByTime(2999);
    expect(window.gtag).toBeUndefined();
    vi.advanceTimersByTime(1);

    expect(gaCalls()).toContainEqual(["config", GA_ID]);
    expect(window[`ga-disable-${GA_ID}`]).toBe(false);
    expect(document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${GA_ID}"]`)).not.toBeNull();
    expect(document.querySelector('script[src^="https://www.clarity.ms/tag/"]')).not.toBeNull();
    expect(pixelCalls()).toEqual([
      ["init", "1042435387262327"],
      ["track", "PageView"],
    ]);
    expect(window.fbq.disablePushState).toBe(true);
  });

  it("a primeira interação libera antes dos 3 s", async () => {
    const { syncAnalytics } = await load();
    syncAnalytics("/blog");
    window.dispatchEvent(new Event("pointerdown"));
    expect(window.gtag).toBeTypeOf("function");
  });

  it("sem aceite dos cookies não carrega nada, nem depois do prazo", async () => {
    const { syncAnalytics } = await load({ consent: "essential" });
    syncAnalytics("/blog");
    vi.advanceTimersByTime(3000);
    expect(window.gtag).toBeUndefined();
    expect(window.clarity).toBeUndefined();
    expect(window.fbq).toBeUndefined();
    expect(window[`ga-disable-${GA_ID}`]).toBe(true);
  });

  it("eventos antes do carregamento entram na fila e são enviados ao carregar", async () => {
    const { syncAnalytics, trackEvent, _pendingGA } = await load();
    syncAnalytics("/blog");
    trackEvent("experiment_impression", { experiment_id: "e1" });
    expect(_pendingGA()).toEqual([["experiment_impression", { experiment_id: "e1" }]]);
    vi.advanceTimersByTime(3000);
    expect(gaEvents("experiment_impression")).toEqual([["event", "experiment_impression", { experiment_id: "e1" }]]);
    expect(_pendingGA()).toEqual([]);
  });

  it("a fila tem limite de 50 eventos", async () => {
    const { trackEvent, _pendingGA } = await load();
    for (let i = 0; i < 60; i++) trackEvent(`e${i}`);
    expect(_pendingGA()).toHaveLength(50);
  });
});

describe("liga/desliga por rota", () => {
  it("entrar no /admin desliga tudo; voltar ao blog religa e conta um PageView novo", async () => {
    const { syncAnalytics } = await load();
    syncAnalytics("/blog");
    vi.advanceTimersByTime(3000);

    goTo("/admin/posts");
    syncAnalytics("/admin/posts");
    expect(window[`ga-disable-${GA_ID}`]).toBe(true);
    expect(clarityCalls()).toContainEqual(["stop"]);
    expect(pixelCalls()).toContainEqual(["consent", "revoke"]);

    goTo("/blog");
    syncAnalytics("/blog");
    expect(window[`ga-disable-${GA_ID}`]).toBe(false);
    expect(clarityCalls()).toContainEqual(["start"]);
    expect(pixelCalls()).toContainEqual(["consent", "grant"]);
    expect(pixelCalls().filter(([a, b]) => a === "track" && b === "PageView")).toHaveLength(2);
  });

  it("mesma rota de novo (resposta ao banner) não repete o PageView", async () => {
    const { syncAnalytics } = await load();
    syncAnalytics("/blog");
    vi.advanceTimersByTime(3000);
    syncAnalytics("/blog");
    expect(pixelCalls().filter(([a]) => a === "track")).toHaveLength(1);
  });

  it("navegador do autor (?notrack=1) não é medido até ?notrack=0", async () => {
    const { syncAnalytics, isAuthorBrowser } = await load();
    goTo("/blog", "?notrack=1");
    expect(isAuthorBrowser()).toBe(true);
    goTo("/blog", "");
    expect(isAuthorBrowser()).toBe(true); // continua marcado
    syncAnalytics("/blog");
    vi.advanceTimersByTime(3000);
    expect(window.gtag).toBeUndefined();

    goTo("/blog", "?notrack=0");
    expect(isAuthorBrowser()).toBe(false);
  });

  it("quem entrou no painel (user no localStorage) fica marcado como autor", async () => {
    const { isAuthorBrowser } = await load();
    localStorage.setItem("user", "1");
    expect(isAuthorBrowser()).toBe(true);
    localStorage.removeItem("user");
    expect(isAuthorBrowser()).toBe(true);
  });

  it("sem localStorage: isAuthorBrowser é false", async () => {
    const { isAuthorBrowser } = await load();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(isAuthorBrowser()).toBe(false);
  });
});

describe("eventos com as ferramentas ativas", () => {
  async function loaded() {
    const a = await load();
    a.syncAnalytics("/blog");
    vi.advanceTimersByTime(3000);
    return a;
  }

  it("trackEvent vai para GA4 e Clarity; para o Pixel só com evento da Meta", async () => {
    const { trackEvent } = await loaded();
    trackEvent("generate_lead", { form: "newsletter" }, { pixel: "Lead", pixelParams: { value: 1 } });
    trackEvent("scroll_75");
    expect(gaEvents("generate_lead")).toEqual([["event", "generate_lead", { form: "newsletter" }]]);
    expect(clarityCalls()).toContainEqual(["event", "generate_lead"]);
    expect(clarityCalls()).toContainEqual(["event", "scroll_75"]);
    expect(pixelCalls()).toContainEqual(["track", "Lead", { value: 1 }]);
    expect(pixelCalls().filter(([, n]) => n === "scroll_75")).toEqual([]);
  });

  it("evento do Pixel sem parâmetros manda objeto vazio", async () => {
    const { trackEvent } = await loaded();
    trackEvent("contact", {}, { pixel: "Contact" });
    expect(pixelCalls()).toContainEqual(["track", "Contact", {}]);
  });

  it("setPageContext marca as gravações do Clarity, ignorando vazios", async () => {
    const { setPageContext } = await loaded();
    setPageContext({ page_type: "post", post_category: "", episode: 3 });
    expect(clarityCalls()).toContainEqual(["set", "page_type", "post"]);
    expect(clarityCalls()).toContainEqual(["set", "episode", "3"]);
    expect(clarityCalls().some(([, k]) => k === "post_category")).toBe(false);
  });

  it("Core Web Vitals vão para o GA4 (CLS em milésimos)", async () => {
    await loaded();
    await flush();
    expect(Object.keys(vitals.callbacks).sort()).toEqual(["CLS", "FCP", "INP", "LCP", "TTFB"]);
    vitals.callbacks.CLS({ name: "CLS", value: 0.123, rating: "good", id: "v1", navigationType: "navigate" });
    vitals.callbacks.LCP({ name: "LCP", value: 2500.4, rating: "needs-improvement", id: "v2", navigationType: "reload" });
    expect(gaEvents("CLS")[0][2]).toMatchObject({ value: 123, metric_value: 0.123, metric_rating: "good", non_interaction: true });
    expect(gaEvents("LCP")[0][2]).toMatchObject({ value: 2500, navigation_type: "reload" });
  });
});

describe("visita vinda de assistente de IA", () => {
  it("manda ai_referral uma vez por sessão e marca o Clarity", async () => {
    sessionStorage.setItem("landing-attribution", JSON.stringify({ landingPath: "/blog/x", referrer: "chatgpt.com" }));
    const { syncAnalytics } = await load();
    syncAnalytics("/blog");
    vi.advanceTimersByTime(3000);
    expect(gaEvents("ai_referral")).toEqual([["event", "ai_referral", { ai_source: "chatgpt", landing_path: "/blog/x" }]]);
    expect(clarityCalls()).toContainEqual(["set", "ai_source", "chatgpt"]);
    expect(sessionStorage.getItem("ai-referral-sent")).toBe("1");
  });

  it("sessão que já mandou não manda de novo (nova carga da página)", async () => {
    sessionStorage.setItem("landing-attribution", JSON.stringify({ referrer: "perplexity.ai" }));
    sessionStorage.setItem("ai-referral-sent", "1");
    const { syncAnalytics } = await load();
    syncAnalytics("/blog");
    vi.advanceTimersByTime(3000);
    expect(gaEvents("ai_referral")).toEqual([]);
  });

  it("visita comum não gera evento", async () => {
    sessionStorage.setItem("landing-attribution", JSON.stringify({ referrer: "www.google.com" }));
    const { syncAnalytics } = await load();
    syncAnalytics("/blog");
    vi.advanceTimersByTime(3000);
    expect(gaEvents("ai_referral")).toEqual([]);
  });
});

describe("utilitários", () => {
  it("contactMethod reconhece email e WhatsApp", async () => {
    const { contactMethod } = await load();
    expect(contactMethod("mailto:oi@x.com")).toBe("email");
    expect(contactMethod("https://wa.me/5551999")).toBe("whatsapp");
    expect(contactMethod("https://api.whatsapp.com/send?phone=1")).toBe("whatsapp");
    expect(contactMethod("https://exemplo.com")).toBeNull();
    expect(contactMethod()).toBeNull();
  });

  it("setPageContext sem Clarity rodando não faz nada", async () => {
    const { setPageContext } = await load();
    expect(() => setPageContext({ page_type: "post" })).not.toThrow();
    expect(window.clarity).toBeUndefined();
  });

  it("openCookiePreferences reabre o banner pelo evento", async () => {
    const { openCookiePreferences, PREFERENCES_EVENT } = await load();
    const listener = vi.fn();
    window.addEventListener(PREFERENCES_EVENT, listener);
    openCookiePreferences();
    window.removeEventListener(PREFERENCES_EVENT, listener);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
