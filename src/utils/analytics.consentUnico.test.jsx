import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

// Aceite único (VITE_CONSENT_SHARED): desligado = igual a hoje; ligado = cookie m0101_consent
// em .marck0101.com.br decide, a chave antiga (cookiesAccepted) não vale, anúncios nunca.
// O jsdom não aceita cookie de outro domínio, então document.cookie vira um pote simulado
// que guarda o texto exato gravado (para conferir Domain, Path etc.).

vi.mock("web-vitals", () => {
  const on = () => () => {};
  return { onCLS: on, onINP: on, onLCP: on, onFCP: on, onTTFB: on };
});

const GA_ID = "G-YMX46P4H2P";
let jar;
let sets;
function fakeCookies() {
  jar = new Map();
  sets = [];
  Object.defineProperty(document, "cookie", {
    configurable: true,
    get: () => [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
    set: (raw) => {
      sets.push(raw);
      const [par] = raw.split(";");
      const i = par.indexOf("=");
      jar.set(par.slice(0, i).trim(), par.slice(i + 1).trim());
    },
  });
}

const hoje = () => new Date().toISOString().slice(0, 10);
let analytics;
async function load({ shared, search = "", cookie, legacy } = {}) {
  const location = { hostname: "blog.marck0101.com.br", protocol: "https:", pathname: "/blog", search, href: "" };
  vi.spyOn(window, "location", "get").mockReturnValue(location);
  vi.stubEnv("VITE_CONSENT_SHARED", shared ? "1" : "");
  if (cookie) jar.set("m0101_consent", cookie);
  if (legacy) localStorage.setItem("cookiesAccepted", legacy);
  vi.resetModules();
  analytics = await import("./analytics");
  return analytics;
}

const ligar = (a, path = "/blog") => {
  a.syncAnalytics(path);
  vi.advanceTimersByTime(3500);
};
const gaCarregou = () => [...document.head.querySelectorAll("script")].some((s) => s.src.includes(`gtag/js?id=${GA_ID}`));
const pixelCarregou = () => typeof window.fbq === "function";
const consentCalls = () =>
  (window.dataLayer || []).map((a) => Array.from(a)).filter(([k]) => k === "consent");

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  sessionStorage.clear();
  fakeCookies();
  for (const k of ["clarity", "gtag", "dataLayer", "fbq", "_fbq", `ga-disable-${GA_ID}`]) delete window[k];
  document.head.innerHTML = '<script id="primeiro"></script>';
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  delete document.cookie;
});

describe("aceite único DESLIGADO (padrão): igual a hoje", () => {
  it("a chave antiga 'all' libera GA4, Clarity e Pixel, e o cookie novo é ignorado", async () => {
    const a = await load({ shared: false, legacy: "all" });
    expect(a.consentShared()).toBe(false);
    expect(a.analyticsAllowed()).toBe(true);
    expect(a.adsAllowed()).toBe(true);
    ligar(a);
    expect(gaCarregou()).toBe(true);
    expect(pixelCarregou()).toBe(true);
    expect(consentCalls()).toEqual([]); // o modo direto não manda Consent Mode, como antes
  });

  it("cookie novo com análise=sim, sem a chave antiga: não mede e o banner aparece", async () => {
    const a = await load({ shared: false, cookie: `v1|${hoje()}|a1d0` });
    expect(a.analyticsAllowed()).toBe(false);
    expect(a.consentAnswered()).toBe(false);
  });

  it("responder grava só a chave antiga, nenhum cookie", async () => {
    const a = await load({ shared: false });
    a.saveConsentChoice("all");
    expect(localStorage.getItem("cookiesAccepted")).toBe("all");
    expect(sets).toEqual([]);
  });
});

describe("aceite único LIGADO", () => {
  it("sem cookie: banner aberto e nada mede (nem com interação e adiamento)", async () => {
    const a = await load({ shared: true });
    expect(a.consentAnswered()).toBe(false);
    ligar(a);
    expect(gaCarregou()).toBe(false);
    expect(window.clarity).toBeUndefined();
    expect(pixelCarregou()).toBe(false);
  });

  it("Aceitar grava m0101_consent no domínio certo e mede só análise (sem Pixel, anúncios negados)", async () => {
    const a = await load({ shared: true });
    a.saveConsentChoice("all");
    expect(sets).toEqual([
      `m0101_consent=v1|${hoje()}|a1d0; Path=/; Max-Age=15552000; SameSite=Lax; Domain=.marck0101.com.br; Secure`,
    ]);
    expect(localStorage.getItem("cookiesAccepted")).toBeNull();
    ligar(a);
    expect(gaCarregou()).toBe(true);
    expect(typeof window.clarity).toBe("function");
    expect(pixelCarregou()).toBe(false);
    expect(consentCalls()).toEqual([
      ["consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" }],
    ]);
  });

  it("Recusar grava análise=não e não mede", async () => {
    const a = await load({ shared: true });
    a.saveConsentChoice("essential");
    expect(sets[0]).toMatch(/^m0101_consent=v1\|\d{4}-\d{2}-\d{2}\|a0d0; .*Domain=\.marck0101\.com\.br/);
    expect(a.consentAnswered()).toBe(true);
    ligar(a);
    expect(gaCarregou()).toBe(false);
  });

  it("cookie com análise=sim vindo de outro site: banner fechado e mede", async () => {
    const a = await load({ shared: true, cookie: `v1|${hoje()}|a1d0` });
    expect(a.consentAnswered()).toBe(true);
    ligar(a);
    expect(gaCarregou()).toBe(true);
  });

  it("revogar (Recusar pelo rodapé) grava não e para a medição na hora", async () => {
    const a = await load({ shared: true, cookie: `v1|${hoje()}|a1d0` });
    ligar(a);
    expect(window[`ga-disable-${GA_ID}`]).toBe(false);
    a.saveConsentChoice("essential");
    expect(jar.get("m0101_consent")).toMatch(/\|a0d0$/);
    a.syncAnalytics("/blog"); // o AnalyticsTracker faz isso ao ouvir o evento cookie-consent
    expect(window[`ga-disable-${GA_ID}`]).toBe(true);
  });

  it("a chave antiga sozinha não vira aceite", async () => {
    const a = await load({ shared: true, legacy: "all" });
    expect(a.consentAnswered()).toBe(false);
    expect(a.analyticsAllowed()).toBe(false);
    ligar(a);
    expect(gaCarregou()).toBe(false);
  });

  it("?notrack=1 vence o aceite", async () => {
    const a = await load({ shared: true, cookie: `v1|${hoje()}|a1d0`, search: "?notrack=1" });
    ligar(a);
    expect(gaCarregou()).toBe(false);
  });

  it("cookie com d1 (anúncios) não liga o Pixel na v1", async () => {
    const a = await load({ shared: true, cookie: `v1|${hoje()}|a1d1` });
    ligar(a);
    expect(gaCarregou()).toBe(true);
    expect(pixelCarregou()).toBe(false);
  });
});

describe("banner com o aceite único", () => {
  async function banner(shared, opts = {}) {
    await load({ shared, ...opts });
    const { default: CookieBanner } = await import("../components/CookieBanner");
    render(<CookieBanner />);
  }

  it("ligado: texto comum aos quatro sites e Recusar com o mesmo destaque de Aceitar", async () => {
    await banner(true);
    expect(screen.getByText(/A escolha vale para os quatro endereços/)).toBeTruthy();
    expect(screen.getByText(/sem anúncios/)).toBeTruthy();
    const recusar = screen.getByRole("button", { name: "Recusar" });
    const aceitar = screen.getByRole("button", { name: "Aceitar" });
    expect(recusar.className).toBe(aceitar.className);
  });

  it("ligado: Preferências de cookies reabre e Recusar revoga em todos", async () => {
    await banner(true, { cookie: `v1|${hoje()}|a1d0` });
    expect(screen.queryByRole("button", { name: "Recusar" })).toBeNull();
    act(() => analytics.openCookiePreferences());
    fireEvent.click(screen.getByRole("button", { name: "Recusar" }));
    expect(jar.get("m0101_consent")).toMatch(/\|a0d0$/);
    expect(sets.at(-1)).toContain("Domain=.marck0101.com.br");
  });

  it("desligado: texto e botões de hoje", async () => {
    await banner(false);
    expect(screen.queryByText(/quatro endereços/)).toBeNull();
    expect(screen.getByText(/Pixel da Meta/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Aceitar" }).className).toContain("bg-blue-600");
  });
});
