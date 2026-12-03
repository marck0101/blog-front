import { useSyncExternalStore } from "react";
import { FEATURES_EVENT, isFeatureOn } from "./features";
import { applyTheme, getThemePref, LEITURA_EVENT, setThemePref, VISITA_KEY } from "./theme";

// Personalizador de leitura do post: tema, tamanho do texto, largura da coluna e
// cor de destaque. Vira atributos no <html> (data-tam, data-larg, data-cor; CSS em
// src/styles/leitura.css) e é aplicado antes de pintar por public/theme-init.js
// (mesmas listas e mesmo formato: se mudar aqui, mude lá).
//
// Formato curto e legível, o mesmo do link ?skin=:  tema-tam-larg-cor
//   ex.: escuro-grande-media-verde
// - Salvo no navegador: só "tam-larg-cor" (localStorage "leitura"); o tema continua
//   na chave "theme", a mesma do botão do topo.
// - Link ?skin=: vale só nesta visita (sessionStorage); o leitor só guarda se clicar
//   em "Usar esta skin".
// - Jornal e Terminal (classe "raiz") têm tema, tipo e cor próprios: só a largura vale.
const KEY = "leitura";
const PARAM = "skin";

export const TEMAS = [
  { value: "sistema", label: "Sistema" },
  { value: "claro", label: "Claro" },
  { value: "escuro", label: "Escuro" },
];
export const TAMANHOS = [
  { value: "normal", label: "Normal" },
  { value: "grande", label: "Grande" },
  { value: "maior", label: "Maior" },
];
export const LARGURAS = [
  { value: "estreita", label: "Estreita" },
  { value: "media", label: "Média" },
  { value: "larga", label: "Larga" },
];
// "swatch" é o degrau 500 (borda); o texto usa o 600 no claro e o 400 no escuro
export const CORES = [
  { value: "tijolo", label: "Tijolo", swatch: "#D9542B" },
  { value: "azul", label: "Azul", swatch: "#5687D7" },
  { value: "verde", label: "Verde", swatch: "#33995D" },
  { value: "violeta", label: "Violeta", swatch: "#916BC7" },
  { value: "grafite", label: "Grafite", swatch: "#7C8998" },
];

export const PADRAO = { tema: "sistema", tam: "normal", larg: "media", cor: "tijolo" };
const values = (list) => list.map((o) => o.value);
const PARTS = { tema: values(TEMAS), tam: values(TAMANHOS), larg: values(LARGURAS), cor: values(CORES) };
const THEME_OF = { claro: "light", escuro: "dark", sistema: "system" };
const TEMA_OF = { light: "claro", dark: "escuro", system: "sistema" };

// "tema-tam-larg-cor" (ou "tam-larg-cor" com withTheme: false) -> objeto, ou null
export function parseSkin(text, { withTheme = true } = {}) {
  if (typeof text !== "string") return null;
  const p = text.trim().toLowerCase().split("-");
  if (p.length === 3 && !withTheme) p.unshift(PADRAO.tema);
  if (p.length !== 4) return null;
  const [tema, tam, larg, cor] = p;
  const ok = PARTS.tema.includes(tema) && PARTS.tam.includes(tam) && PARTS.larg.includes(larg) && PARTS.cor.includes(cor);
  return ok ? { tema, tam, larg, cor } : null;
}

export const formatSkin = ({ tema, tam, larg, cor }) => [tema, tam, larg, cor].join("-");

const isAdminPath = (path) => path.startsWith("/admin");
const isEra = () => document.documentElement.classList.contains("raiz");

function readStorage(store, key) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}

// ?skin= na URL vira a skin desta visita (o theme-init já faz isso no carregamento;
// aqui cobre a navegação interna). Devolve true se havia um link válido.
export function captureParam(search = window.location.search) {
  const skin = parseSkin(new URLSearchParams(search).get(PARAM));
  if (!skin || !isFeatureOn("skins")) return false;
  try {
    sessionStorage.setItem(VISITA_KEY, formatSkin(skin));
  } catch {
    /* sem sessionStorage: o theme-init já aplicou nesta carga */
  }
  return true;
}

const getVisita = () => parseSkin(readStorage("sessionStorage", VISITA_KEY));

// Skin em vigor. "visita" = veio de um link e ainda não foi guardada.
// Mesmo objeto enquanto nada muda (useSyncExternalStore compara por referência).
let snapshot = { key: null, value: null };
export function getLeitura() {
  const visita = getVisita();
  const saved = parseSkin(readStorage("localStorage", KEY), { withTheme: false });
  const value = visita
    ? { ...visita, visita: true }
    : { ...PADRAO, ...saved, tema: TEMA_OF[getThemePref()], visita: false };
  const key = formatSkin(value) + value.visita;
  if (key !== snapshot.key) snapshot = { key, value };
  return snapshot.value;
}

// Atributos no <html>: só o que foge do padrão
export function applyLeitura(path = window.location.pathname) {
  const root = document.documentElement;
  const on = isFeatureOn("skins") && !isAdminPath(path);
  const { tam, larg, cor } = on ? getLeitura() : PADRAO;
  const era = isEra();
  const set = (name, value, padrao, applies = true) => {
    if (applies && value !== padrao) root.setAttribute(name, value);
    else root.removeAttribute(name);
  };
  set("data-tam", tam, PADRAO.tam, !era);
  set("data-larg", larg, PADRAO.larg);
  set("data-cor", cor, PADRAO.cor, !era);
}

function emit() {
  window.dispatchEvent(new Event(LEITURA_EVENT)); // o ouvinte do fim do arquivo aplica
}

function saveParts({ tam, larg, cor }) {
  try {
    if (tam === PADRAO.tam && larg === PADRAO.larg && cor === PADRAO.cor) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, [tam, larg, cor].join("-"));
  } catch {
    /* sem localStorage: vale só nesta visita */
  }
}

// part: "tema" | "tam" | "larg" | "cor". Em visita, mexe só na visita.
export function setPart(part, value) {
  if (!PARTS[part]?.includes(value)) return getLeitura();
  const atual = getLeitura();
  if (atual.visita) {
    try {
      sessionStorage.setItem(VISITA_KEY, formatSkin({ ...atual, [part]: value }));
    } catch {
      /* sem sessionStorage: segue como estava */
    }
    applyTheme();
  } else if (part === "tema") {
    setThemePref(THEME_OF[value]);
  } else {
    saveParts({ ...atual, [part]: value });
  }
  emit();
  return getLeitura();
}

// "Usar esta skin": guarda a skin do link (o tema vai para a chave "theme")
export function adoptVisita() {
  const visita = getVisita();
  if (!visita) return;
  setThemePref(THEME_OF[visita.tema]); // também encerra a visita
  saveParts(visita);
  emit();
}

// Descarta a skin do link e volta para a do leitor
export function dropVisita() {
  try {
    sessionStorage.removeItem(VISITA_KEY);
  } catch {
    /* sem sessionStorage */
  }
  applyTheme();
  emit();
}

// Volta tema, tamanho, largura e cor ao padrão (não mexe no estilo de época)
export function resetLeitura() {
  try {
    sessionStorage.removeItem(VISITA_KEY);
    localStorage.removeItem(KEY);
  } catch {
    /* sem storage */
  }
  setThemePref("system");
  emit();
}

export function shareUrl(skin = getLeitura(), { origin, pathname } = window.location) {
  return `${origin}${pathname}?${PARAM}=${formatSkin(skin)}`;
}

function subscribe(onChange) {
  window.addEventListener(LEITURA_EVENT, onChange);
  window.addEventListener(FEATURES_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(LEITURA_EVENT, onChange);
    window.removeEventListener(FEATURES_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const useLeitura = () => useSyncExternalStore(subscribe, getLeitura, () => ({ ...PADRAO, visita: false }));

// Recurso ligado/desligado no painel, ou visita encerrada pelo botão de tema do topo:
// reaplica os atributos
if (typeof window !== "undefined") {
  window.addEventListener(FEATURES_EVENT, () => applyLeitura());
  window.addEventListener(LEITURA_EVENT, () => applyLeitura());
}
