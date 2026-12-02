// Tema do site: "light" | "dark" | "system" (segue o prefers-color-scheme).
// Sem nada salvo, segue o sistema.
const KEY = "theme";
const media = () => window.matchMedia?.("(prefers-color-scheme: dark)");

// Link ?skin= (src/utils/leitura.js): o tema do link vale só nesta visita, guardado
// em sessionStorage junto do resto da skin ("tema-tam-larg-cor").
export const VISITA_KEY = "leitura-visita";
export const LEITURA_EVENT = "leitura-change";
const VISITA_TEMA = { claro: "light", escuro: "dark", sistema: "system" };

function visitaTema() {
  try {
    return VISITA_TEMA[sessionStorage.getItem(VISITA_KEY)?.split("-")[0]] || null;
  } catch {
    return null;
  }
}

export function getThemePref() {
  const visita = visitaTema();
  if (visita) return visita;
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(pref = getThemePref()) {
  if (pref !== "system") return pref;
  return media()?.matches ? "dark" : "light";
}

// Classe "dark" do Tailwind + color-scheme (barras de rolagem e campos nativos).
// Estilo de época ligado (classe "raiz", src/utils/skin.js): a época manda e o
// tema não vale. Jornal é sempre papel claro; Terminal, sempre escuro. A
// preferência do leitor continua salva e volta no visual atual.
export function applyTheme(pref = getThemePref()) {
  const root = document.documentElement;
  const theme = root.classList.contains("terminal")
    ? "dark"
    : root.classList.contains("jornal")
      ? "light"
      : resolveTheme(pref);
  root.classList.toggle("dark", theme === "dark" && !root.classList.contains("raiz"));
  root.style.colorScheme = theme;
  return theme;
}

export function setThemePref(pref) {
  // Mexer no tema pelo botão do topo encerra a visita com a skin de um link
  try {
    sessionStorage.removeItem(VISITA_KEY);
  } catch {
    /* sem sessionStorage: nada a encerrar */
  }
  try {
    if (pref === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  } catch {
    /* sem localStorage: vale só nesta visita */
  }
  const theme = applyTheme(pref);
  window.dispatchEvent(new Event(LEITURA_EVENT)); // o painel de leitura acompanha o tema
  return theme;
}

// No modo "sistema", acompanha a troca de tema do sistema operacional
export function watchSystemTheme(onChange) {
  const mq = media();
  if (!mq) return () => {};
  const handler = () => {
    if (getThemePref() === "system") onChange(applyTheme("system"));
  };
  mq.addEventListener("change", handler);
  return () => mq.removeEventListener("change", handler);
}
