// Tema antes de pintar qualquer coisa (mesma regra de src/utils/theme.js): o
// HTML pré-renderizado do post já aparece no tema escuro, sem piscar claro.
// Arquivo separado, não inline: a CSP só libera script do próprio site (SEC-02).
(function () {
  // Marca "tem JavaScript": o CSS só reserva a altura da enquete do post nesse caso
  document.documentElement.classList.add("js");
  var t = "system";
  try {
    t = localStorage.getItem("theme") || "system";
  } catch {
    /* sem localStorage: segue o tema do sistema */
  }
  if (t !== "light" && t !== "dark") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

  // Estilo de época (mesma regra de src/utils/skin.js). O painel não tem.
  // "atual" (nunca salvo) = Relatório de campo, o padrão desde 01/12/2026.
  // document.write, não appendChild: só o <link> escrito pelo parser segura a
  // pintura em todo navegador, e a página não pisca no visual atual.
  var skin = null;
  try {
    skin = localStorage.getItem("skin");
  } catch {
    /* sem localStorage: visual atual */
  }
  if (skin === "raiz") skin = "jornal";
  // Desligado no painel (Recursos do blog; última resposta da API, src/utils/features.js)
  try {
    if (JSON.parse(localStorage.getItem("site-features") || "{}").skins === false) skin = null;
  } catch {
    /* sem localStorage ou valor estragado: segue o padrão (ligado) */
  }
  if ((skin === "jornal" || skin === "terminal") && location.pathname.indexOf("/admin") !== 0) {
    document.documentElement.classList.add("raiz", skin);
    document.write('<link id="skin-raiz" rel="stylesheet" href="/skins/raiz.css">');
    // Fiel à época: Jornal sempre claro, Terminal sempre escuro (o tema salvo
    // volta no visual atual). Mesma regra de applyTheme em src/utils/theme.js.
    t = skin === "terminal" ? "dark" : "light";
    document.documentElement.classList.remove("dark");
  } else {
    document.documentElement.classList.toggle("dark", t === "dark");
    // Visual padrão: Relatório de campo (src/styles/relatorio.css). Fora do painel.
    if (location.pathname.indexOf("/admin") !== 0) {
      document.documentElement.classList.add("relatorio");
      // Só a fonte do título já a caminho (o título costuma ser o LCP); a do corpo
      // não disputa banda com ele e entra com font-display: swap.
      document.write('<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/fraunces-600.woff2">');
    }
  }
  document.documentElement.style.colorScheme = t;
})();
