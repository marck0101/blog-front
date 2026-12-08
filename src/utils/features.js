import { useSyncExternalStore } from "react";
import api from "../services/api";

// Recursos do blog que o painel liga e desliga (Recursos do blog, backend
// app/config/features.js). Padrão = ligado: sem resposta da API o leitor vê tudo.
// Exceção: adminTutorial nasce DESLIGADO (é opt-in do painel; o leitor não usa).
// Por isso nada aqui decide "ligado" por ausência: o padrão vem de FEATURE_DEFAULTS
// e o painel lê com === true (useAdminTutorial).
// A última resposta fica no navegador: o public/theme-init.js lê antes de pintar
// (estilo desligado não pisca) e a próxima visita já abre certa.
export const FEATURE_DEFAULTS = {
  skins: true,
  terminalOffer: true,
  toc: true,
  readingProgress: true,
  readingHistory: true,
  suggestions: true,
  paths: true,
  polls: true,
  newsletterMidPost: false, // Caixa de inscrição no meio do post (nasce desligada)
  adminTutorial: false, // Modo tutorial do painel: menu em grupos, "?" e Comece aqui
};

// Texto da caixa do meio do post (backend: newsletterBox em /settings/features).
// Sem resposta da API: a promessa padrão, sem isca.
export const NEWSLETTER_BOX_DEFAULT = {
  promessa: "1 e-mail por semana com o que funcionou em anúncios e medição para negócios locais. Sem spam.",
  isca: "",
  iscaUrl: "",
};
const BOX_KEY = "site-newsletter-box";
const BOX_EVENT = "newsletter-box-change";
// A última resposta fica no navegador: o texto da próxima visita já abre certo (sem pulo de layout)
// null = inválido (sem promessa). Só campos conhecidos; só link https (vai para um href)
function normalizeBox(box) {
  if (!box || typeof box.promessa !== "string" || !box.promessa.trim()) return null;
  return {
    promessa: box.promessa,
    isca: typeof box.isca === "string" ? box.isca : "",
    iscaUrl: typeof box.iscaUrl === "string" && /^https:\/\//.test(box.iscaUrl) ? box.iscaUrl : "",
  };
}
let newsletterBox = (() => {
  try {
    return normalizeBox(JSON.parse(localStorage.getItem(BOX_KEY) || "null")) || NEWSLETTER_BOX_DEFAULT;
  } catch {
    return NEWSLETTER_BOX_DEFAULT;
  }
})();

export function saveNewsletterBox(box) {
  const next = normalizeBox(box);
  if (!next) return;
  if (JSON.stringify(next) === JSON.stringify(newsletterBox)) return;
  newsletterBox = next;
  try {
    localStorage.setItem(BOX_KEY, JSON.stringify(next));
  } catch {
    /* sem localStorage: fica na memória */
  }
  window.dispatchEvent(new Event(BOX_EVENT));
}

export const getNewsletterBox = () => newsletterBox;
function subscribeBox(onChange) {
  window.addEventListener(BOX_EVENT, onChange);
  return () => window.removeEventListener(BOX_EVENT, onChange);
}
export const useNewsletterBox = () => useSyncExternalStore(subscribeBox, getNewsletterBox, () => NEWSLETTER_BOX_DEFAULT);

const KEY = "site-features";
export const FEATURES_EVENT = "features-change";

let memory = null; // sem localStorage: vale só nesta visita
let snapshot = { raw: undefined, value: FEATURE_DEFAULTS };

function readRaw() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return memory;
  }
}

// Só os nomes conhecidos e só true/false; o resto fica no padrão
function normalize(features) {
  const out = { ...FEATURE_DEFAULTS };
  for (const name of Object.keys(FEATURE_DEFAULTS)) {
    if (typeof features?.[name] === "boolean") out[name] = features[name];
  }
  return out;
}

// Mesmo objeto enquanto nada muda (useSyncExternalStore compara por referência)
export function getFeatures() {
  const raw = readRaw();
  if (raw !== snapshot.raw) {
    let parsed = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      /* valor estragado: padrão */
    }
    snapshot = { raw, value: normalize(parsed) };
  }
  return snapshot.value;
}

export const isFeatureOn = (name) => getFeatures()[name] !== false;

export function saveFeatures(features) {
  const raw = JSON.stringify(normalize(features));
  if (raw === readRaw()) return;
  memory = raw;
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    /* sem localStorage: fica na memória */
  }
  window.dispatchEvent(new Event(FEATURES_EVENT));
}

// Uma busca por carregamento da página (o blog chama ao montar o layout)
let loading = null;
export function loadFeatures() {
  if (!loading) {
    loading = api
      .get("/settings/features", { cacheable: true })
      .then(({ data }) => {
        saveFeatures(data?.features);
        saveNewsletterBox(data?.newsletterBox);
      })
      .catch(() => {
        /* API fora: fica a última resposta (ou o padrão) */
      });
  }
  return loading;
}

function subscribe(onChange) {
  window.addEventListener(FEATURES_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(FEATURES_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const useFeatures = () => useSyncExternalStore(subscribe, getFeatures, () => FEATURE_DEFAULTS);

// Modo tutorial do painel: desligado = admin clássico (menu simples, sem "?" nem
// textos de apoio). Só vale true explícito. O Header busca o estado ao montar.
export const useAdminTutorial = () => useFeatures().adminTutorial === true;
