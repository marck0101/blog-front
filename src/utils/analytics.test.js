import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyticsAllowed, CONSENT_KEY, isPrivatePath } from "./analytics";

// GA4, Clarity e Pixel nunca rodam onde há dado de assinante (SEC-03)
describe("isPrivatePath", () => {
  it.each(["/admin", "/admin/subscribers", "/cancelar-inscricao"])("%s não é medido", (path) => {
    expect(isPrivatePath(path)).toBe(true);
  });

  it.each(["/blog", "/blog/um-post", "/seasons", "/favoritos"])("%s é medido", (path) => {
    expect(isPrivatePath(path)).toBe(false);
  });
});

// T2 (LGPD): nada de GA4, Clarity ou Pixel antes do aceite explícito
describe("analyticsAllowed", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("sem resposta ao banner: não mede", () => {
    expect(analyticsAllowed()).toBe(false);
  });

  it("recusou: não mede", () => {
    localStorage.setItem(CONSENT_KEY, "essential");
    expect(analyticsAllowed()).toBe(false);
  });

  it("aceitou: mede", () => {
    localStorage.setItem(CONSENT_KEY, "all");
    expect(analyticsAllowed()).toBe(true);
  });

  it("sem localStorage: não mede", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(analyticsAllowed()).toBe(false);
  });
});

// R5: evento antes do GA4 carregar (carregamento adiado) vai para a fila, só com aceite
describe("fila do GA4 antes do carregamento", () => {
  const setHost = (host) => vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, hostname: host, pathname: "/blog", search: "" });
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("sem aceite: não guarda", async () => {
    const { trackEvent, _pendingGA } = await import("./analytics");
    setHost("blog.marck0101.com.br");
    const before = _pendingGA().length;
    trackEvent("experiment_impression", { experiment_id: "x", variant_id: "a" });
    expect(_pendingGA().length).toBe(before);
  });

  it("com aceite, em produção: guarda para enviar quando o GA4 carregar", async () => {
    const { trackEvent, _pendingGA } = await import("./analytics");
    setHost("blog.marck0101.com.br");
    localStorage.setItem(CONSENT_KEY, "all");
    trackEvent("experiment_impression", { experiment_id: "x", variant_id: "a" });
    expect(_pendingGA()).toContainEqual(["experiment_impression", { experiment_id: "x", variant_id: "a" }]);
  });

  it("fora de produção: não guarda", async () => {
    const { trackEvent, _pendingGA } = await import("./analytics");
    setHost("localhost");
    localStorage.setItem(CONSENT_KEY, "all");
    const before = _pendingGA().length;
    trackEvent("x_event", {});
    expect(_pendingGA().length).toBe(before);
  });
});

// T2: GTM único com Consent Mode v2 (VITE_GTM_ID)
describe("GTM único", () => {
  const setLoc = (hostname, pathname = "/blog", search = "") =>
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, hostname, pathname, search });
  const scripts = () => [...document.head.querySelectorAll("script")].map((s) => s.src);
  const gtmScripts = () => scripts().filter((s) => s.includes("/gtm.js"));
  const directScripts = () => scripts().filter((s) => /gtag\/js|clarity\.ms|fbevents/.test(s));
  const cmds = () => (window.dataLayer || []).filter((e) => e && e[0] === "consent").map((e) => [e[1], { ...e[2] }]);

  async function run(env, { path = "/blog", host = "blog.marck0101.com.br", consent = "all", search = "" } = {}) {
    vi.resetModules();
    vi.stubEnv("VITE_GTM_ID", env);
    setLoc(host, path, search);
    if (consent) localStorage.setItem(CONSENT_KEY, consent);
    const mod = await import("./analytics");
    mod.syncAnalytics(path);
    return mod;
  }
  const liberar = () => vi.advanceTimersByTime(3100);

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    document.head.innerHTML = "";
    document.head.appendChild(document.createElement("script")); // Clarity/Pixel inserem antes do 1º script
    delete window.dataLayer;
    delete window.gtag;
    delete window.fbq;
    delete window._fbq;
    delete window.clarity;
    delete window["ga-disable-G-YMX46P4H2P"];
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sem VITE_GTM_ID: caminho atual (gtag direto, nenhum gtm.js)", async () => {
    await run("");
    liberar();
    expect(gtmScripts()).toHaveLength(0);
    expect(scripts().some((s) => s.includes("gtag/js?id=G-"))).toBe(true);
  });

  it.each(["GTM-abc123", "GTM-", "gtm-ABC123", "G-ABC123", "GTM-AB C", "x GTM-ABC123"])("ID inválido %s é ignorado", async (id) => {
    await run(id);
    liberar();
    expect(gtmScripts()).toHaveLength(0);
    expect(scripts().some((s) => s.includes("gtag/js?id=G-"))).toBe(true);
  });

  it("com ID válido e aceite: só o gtm.js, com consent default negado antes", async () => {
    await run("GTM-ABC123");
    expect(gtmScripts()).toHaveLength(0); // nada antes da liberação da página
    liberar();
    expect(gtmScripts()).toEqual(["https://www.googletagmanager.com/gtm.js?id=GTM-ABC123"]);
    expect(directScripts()).toHaveLength(0);
    expect(window.fbq).toBeUndefined();
    // só a fila do Clarity (para a tag do contêiner), sem o script clarity.ms
    expect(typeof window.clarity).toBe("function");
    const [def, upd] = cmds();
    expect(def[0]).toBe("default");
    expect(def[1]).toMatchObject({ ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
    expect(upd).toEqual(["update", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" }]);
    // o default entra no dataLayer antes do evento gtm.js
    const iDefault = window.dataLayer.findIndex((e) => e[0] === "consent" && e[1] === "default");
    const iStart = window.dataLayer.findIndex((e) => e.event === "gtm.js");
    expect(iDefault).toBeLessThan(iStart);
  });

  it.each([[null], ["essential"]])("sem aceite (%s): nada carrega", async (consent) => {
    await run("GTM-ABC123", { consent });
    liberar();
    expect(gtmScripts()).toHaveLength(0);
    expect(window.dataLayer).toBeUndefined();
    expect(window.clarity).toBeUndefined();
  });

  it("fora do host de produção: nada carrega", async () => {
    await run("GTM-ABC123", { host: "localhost" });
    liberar();
    expect(gtmScripts()).toHaveLength(0);
  });

  it("/admin não carrega", async () => {
    await run("GTM-ABC123", { path: "/admin/cockpit" });
    liberar();
    expect(gtmScripts()).toHaveLength(0);
  });

  it("navegador do autor (opt-out) não carrega", async () => {
    localStorage.setItem("analytics-optout", "1");
    await run("GTM-ABC123");
    liberar();
    expect(gtmScripts()).toHaveLength(0);
  });

  it("eventos vão para o dataLayer com mesmo nome e parâmetros, inclusive os da fila", async () => {
    const { trackEvent, _pendingGA } = await run("GTM-ABC123");
    trackEvent("share", { post_slug: "a" }); // antes de carregar: fila
    expect(_pendingGA()).toHaveLength(1);
    liberar();
    expect(window.dataLayer).toContainEqual({ event: "share", post_slug: "a" });
    expect(_pendingGA()).toHaveLength(0);
    trackEvent("poll_vote", { post_slug: "b" });
    expect(window.dataLayer).toContainEqual({ event: "poll_vote", post_slug: "b" });
  });

  it("Clarity no GTM: contexto da página e eventos entram na fila que a tag do contêiner reaproveita", async () => {
    const { trackEvent, setPageContext } = await run("GTM-ABC123");
    liberar();
    setPageContext({ page_type: "post", post_category: "trafego", vazio: "" });
    trackEvent("share", { post_slug: "a" });
    const q = window.clarity.q.map((a) => [...a]);
    expect(q).toContainEqual(["set", "page_type", "post"]);
    expect(q).toContainEqual(["set", "post_category", "trafego"]);
    expect(q).toContainEqual(["event", "share"]);
    expect(q.some((a) => a[1] === "vazio")).toBe(false);
  });

  it("Clarity no GTM: depois da revogação, nada mais entra na fila", async () => {
    const { setPageContext, syncAnalytics } = await run("GTM-ABC123");
    liberar();
    localStorage.setItem(CONSENT_KEY, "essential");
    syncAnalytics("/blog");
    const antes = (window.clarity.q || []).length;
    setPageContext({ page_type: "post" });
    expect((window.clarity.q || []).length).toBe(antes);
  });

  it("revogação: consent update denied e eventos deixam de ir ao dataLayer", async () => {
    const { trackEvent, syncAnalytics } = await run("GTM-ABC123");
    liberar();
    localStorage.setItem(CONSENT_KEY, "essential");
    syncAnalytics("/blog");
    expect(cmds().at(-1)).toEqual(["update", expect.objectContaining({ analytics_storage: "denied", ad_storage: "denied" })]);
    trackEvent("share", { post_slug: "c" });
    expect(window.dataLayer).not.toContainEqual({ event: "share", post_slug: "c" });
  });
});
