// Menu do painel recolhido (só ícones) a partir de 1024px. Preferência por navegador; aberto é o
// padrão. O visual vem do CSS (variante `recolhido:` e --admin-menu em global.css), pelo atributo
// que public/theme-init.js também põe antes de pintar.
const KEY = "admin-menu";

export function menuRecolhido() {
  try {
    return localStorage.getItem(KEY) === "recolhido";
  } catch {
    return document.documentElement.dataset.adminMenu === "recolhido";
  }
}

export function aplicarMenu(recolhido) {
  if (recolhido) document.documentElement.dataset.adminMenu = "recolhido";
  else delete document.documentElement.dataset.adminMenu;
}

export function salvarMenu(recolhido) {
  try {
    localStorage.setItem(KEY, recolhido ? "recolhido" : "aberto");
  } catch {
    /* sem localStorage: vale só nesta visita */
  }
}

// Foco no conteúdo depois de navegar pelo menu ou por atalho. O Header é remontado a cada página,
// por isso o pedido fica aqui, fora dele.
let focoPendente = false;
export const pedirFocoNoConteudo = () => {
  focoPendente = true;
};

export function focarConteudo() {
  const main = document.querySelector("main");
  if (!main) return;
  main.tabIndex = -1;
  main.focus({ preventScroll: true });
}

export function atenderFocoPendente() {
  if (!focoPendente) return;
  focoPendente = false;
  focarConteudo();
}
