// Tema antes de pintar qualquer coisa (mesma regra de src/utils/theme.js): o
// HTML pré-renderizado do post já aparece no tema escuro, sem piscar claro.
// Arquivo separado, não inline: a CSP só libera script do próprio site (SEC-02).
(function () {
  var admin = location.pathname.indexOf("/admin") === 0;

  // Leitura (src/utils/leitura.js). ?skin=tema-tam-larg-cor vale só nesta visita
  // (sessionStorage); o que o leitor salva é "tam-larg-cor" (localStorage "leitura").
  // "pl" devolve [tema, tam, larg, cor] ou null; tema vazio = sem tema (só salvo).
  var TM = ["claro", "escuro", "sistema"], TA = ["normal", "grande", "maior"];
  var LA = ["estreita", "media", "larga"], CO = ["tijolo", "azul", "verde", "violeta", "grafite"];
  function pl(s) {
    var p = (s || "").split("-");
    if (p.length === 3) p.unshift("");
    var ok = p.length === 4 && (!p[0] || TM.indexOf(p[0]) >= 0);
    return ok && TA.indexOf(p[1]) >= 0 && LA.indexOf(p[2]) >= 0 && CO.indexOf(p[3]) >= 0 ? p : null;
  }
  var lei = null, visita = null;
  try {
    if (!admin && JSON.parse(localStorage.getItem("site-features") || "{}").skins !== false) {
      var q = pl(new URLSearchParams(location.search).get("skin"));
      if (q && q[0]) sessionStorage.setItem("leitura-visita", q.join("-"));
      visita = pl(sessionStorage.getItem("leitura-visita"));
      lei = visita || pl(localStorage.getItem("leitura"));
    }
  } catch {
    /* sem storage ou valor estragado: leitura padrão */
  }

  // Marca "tem JavaScript": o CSS só reserva a altura da enquete do post nesse caso
  document.documentElement.classList.add("js");
  var t = "system";
  try {
    t = localStorage.getItem("theme") || "system";
    // Menu do painel só com ícones (src/utils/adminMenu.js)
    if (admin && localStorage.getItem("admin-menu") === "recolhido") document.documentElement.dataset.adminMenu = "recolhido";
  } catch {
    /* sem localStorage: segue o tema do sistema */
  }
  if (visita) t = { claro: "light", escuro: "dark" }[visita[0]] || "system";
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
  if ((skin === "jornal" || skin === "terminal") && !admin) {
    document.documentElement.classList.add("raiz", skin);
    document.write('<link id="skin-raiz" rel="stylesheet" href="/skins/raiz.css">');
    // Fiel à época: Jornal sempre claro, Terminal sempre escuro (o tema salvo
    // volta no visual atual). Mesma regra de applyTheme em src/utils/theme.js.
    t = skin === "terminal" ? "dark" : "light";
    document.documentElement.classList.remove("dark");
    if (lei) lei[1] = lei[3] = ""; // época tem tipo e cor próprios: só a largura vale
  } else {
    document.documentElement.classList.toggle("dark", t === "dark");
    // Visual padrão: Relatório de campo (src/styles/relatorio.css). Fora do painel.
    if (!admin) {
      document.documentElement.classList.add("relatorio");
      // Já a caminho: título (LCP) e Plex Mono da linha de dados (9 KB, CLS).
      // O corpo não disputa banda e entra com font-display: swap.
      for (var f of ["fraunces-600", "plex-mono-400"])
        document.write('<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/' + f + '.woff2">');
    }
  }
  document.documentElement.style.colorScheme = t;
  // Só o que foge do padrão ganha atributo (CSS em src/styles/leitura.css)
  if (lei) {
    if (lei[1] && lei[1] !== "normal") document.documentElement.setAttribute("data-tam", lei[1]);
    if (lei[2] !== "media") document.documentElement.setAttribute("data-larg", lei[2]);
    if (lei[3] && lei[3] !== "tijolo") document.documentElement.setAttribute("data-cor", lei[3]);
  }
})();
