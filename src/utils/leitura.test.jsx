import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  adoptVisita,
  applyLeitura,
  captureParam,
  CORES,
  dropVisita,
  formatSkin,
  getLeitura,
  parseSkin,
  resetLeitura,
  setPart,
  shareUrl,
} from "./leitura";
import { setThemePref } from "./theme";
import Leitura from "../components/Leitura";

const root = document.documentElement;
const here = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(here, rel), "utf8");

vi.mock("./analytics", () => ({ trackEvent: vi.fn() }));
import { trackEvent } from "./analytics";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  root.className = "";
  ["data-tam", "data-larg", "data-cor"].forEach((a) => root.removeAttribute(a));
  window.matchMedia = vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  window.history.replaceState(null, "", "/blog/um-post");
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("formato do ?skin=", () => {
  it("lê e escreve tema-tam-larg-cor", () => {
    const skin = parseSkin("escuro-grande-estreita-verde");
    expect(skin).toEqual({ tema: "escuro", tam: "grande", larg: "estreita", cor: "verde" });
    expect(formatSkin(skin)).toBe("escuro-grande-estreita-verde");
  });

  it("aceita maiúsculas e espaços nas pontas", () => {
    expect(parseSkin(" Claro-Normal-Media-Tijolo ")).toMatchObject({ tema: "claro", cor: "tijolo" });
  });

  it.each([
    null,
    "",
    "escuro",
    "escuro-grande-media",
    "escuro-grande-media-verde-extra",
    "roxo-grande-media-verde",
    "escuro-gigante-media-verde",
    "escuro-grande-enorme-verde",
    "escuro-grande-media-rosa",
    "<script>-a-b-c",
    "escuro-grande-media-#ff0000", // cor livre nunca entra: só as 5 testadas
  ])("recusa %s", (text) => {
    expect(parseSkin(text)).toBeNull();
  });

  it("o formato salvo não leva o tema (ele fica na chave theme)", () => {
    expect(parseSkin("grande-larga-azul", { withTheme: false })).toEqual({
      tema: "sistema",
      tam: "grande",
      larg: "larga",
      cor: "azul",
    });
    expect(parseSkin("grande-larga-azul")).toBeNull();
  });
});

describe("escolha do leitor", () => {
  it("começa no padrão, sem atributos nem nada salvo", () => {
    applyLeitura();
    expect(getLeitura()).toMatchObject({ tema: "sistema", tam: "normal", larg: "media", cor: "tijolo", visita: false });
    expect(root.hasAttribute("data-tam") || root.hasAttribute("data-larg") || root.hasAttribute("data-cor")).toBe(false);
    expect(localStorage.getItem("leitura")).toBeNull();
  });

  it("salva tamanho, largura e cor e aplica no <html>", () => {
    setPart("tam", "grande");
    setPart("larg", "larga");
    setPart("cor", "verde");
    expect(localStorage.getItem("leitura")).toBe("grande-larga-verde");
    expect(root.getAttribute("data-tam")).toBe("grande");
    expect(root.getAttribute("data-larg")).toBe("larga");
    expect(root.getAttribute("data-cor")).toBe("verde");
  });

  it("voltar ao padrão apaga o que foi salvo e os atributos", () => {
    setPart("cor", "azul");
    setPart("cor", "tijolo");
    expect(localStorage.getItem("leitura")).toBeNull();
    expect(root.hasAttribute("data-cor")).toBe(false);
  });

  it("o tema usa a mesma chave do botão do topo", () => {
    setPart("tema", "escuro");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(root.classList.contains("dark")).toBe(true);
    expect(getLeitura().tema).toBe("escuro");
    setThemePref("light"); // botão do topo
    expect(getLeitura().tema).toBe("claro");
    setPart("tema", "sistema");
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("ignora valor fora da lista", () => {
    setPart("cor", "rosa");
    setPart("tam", "gigante");
    setPart("inexistente", "x");
    expect(localStorage.getItem("leitura")).toBeNull();
  });

  it("valor salvo estragado cai no padrão", () => {
    localStorage.setItem("leitura", "enorme-larga-verde");
    expect(getLeitura()).toMatchObject({ tam: "normal", larg: "media", cor: "tijolo" });
  });

  it("restaurar padrão limpa tema, tamanho, largura e cor", () => {
    setPart("tema", "escuro");
    setPart("tam", "maior");
    resetLeitura();
    expect(localStorage.getItem("leitura")).toBeNull();
    expect(localStorage.getItem("theme")).toBeNull();
    expect(root.hasAttribute("data-tam")).toBe(false);
  });

  it("Jornal e Terminal: só a largura vale (tamanho e cor ficam fora)", () => {
    setPart("tam", "maior");
    setPart("cor", "verde");
    setPart("larg", "larga");
    root.classList.add("raiz", "jornal");
    applyLeitura();
    expect(root.hasAttribute("data-tam")).toBe(false);
    expect(root.hasAttribute("data-cor")).toBe(false);
    expect(root.getAttribute("data-larg")).toBe("larga");
    root.classList.remove("raiz", "jornal");
    applyLeitura();
    expect(root.getAttribute("data-tam")).toBe("maior"); // a escolha continua salva
  });

  it("recurso desligado no painel: nada é aplicado", () => {
    setPart("cor", "verde");
    localStorage.setItem("site-features", JSON.stringify({ skins: false }));
    applyLeitura();
    expect(root.hasAttribute("data-cor")).toBe(false);
  });

  it("no /admin nunca aplica", () => {
    setPart("cor", "verde");
    applyLeitura("/admin/posts");
    expect(root.hasAttribute("data-cor")).toBe(false);
  });
});

describe("skin de um link", () => {
  it("vale só nesta visita: não grava no localStorage", () => {
    expect(captureParam("?skin=escuro-maior-estreita-violeta")).toBe(true);
    expect(getLeitura()).toMatchObject({ visita: true, tema: "escuro", tam: "maior", cor: "violeta" });
    expect(localStorage.getItem("leitura")).toBeNull();
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("link inválido não faz nada", () => {
    expect(captureParam("?skin=<img>")).toBe(false);
    expect(getLeitura().visita).toBe(false);
  });

  it("Usar esta skin guarda tudo e encerra a visita", () => {
    captureParam("?skin=escuro-maior-estreita-violeta");
    adoptVisita();
    expect(getLeitura()).toMatchObject({ visita: false, tema: "escuro", tam: "maior", larg: "estreita", cor: "violeta" });
    expect(localStorage.getItem("leitura")).toBe("maior-estreita-violeta");
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("Voltar à minha descarta o link e mantém o que o leitor tinha", () => {
    setPart("cor", "azul");
    captureParam("?skin=escuro-maior-estreita-violeta");
    expect(getLeitura().cor).toBe("violeta");
    dropVisita();
    expect(getLeitura()).toMatchObject({ visita: false, cor: "azul", tam: "normal" });
    expect(root.getAttribute("data-cor")).toBe("azul");
  });

  it("mexer no painel durante a visita muda só a visita", () => {
    captureParam("?skin=claro-normal-media-azul");
    setPart("cor", "verde");
    expect(getLeitura()).toMatchObject({ visita: true, cor: "verde" });
    expect(localStorage.getItem("leitura")).toBeNull();
  });

  it("o botão de tema do topo encerra a visita", () => {
    captureParam("?skin=escuro-normal-media-azul");
    setThemePref("light");
    expect(getLeitura().visita).toBe(false);
  });

  it("o link copiado leva tema, tamanho, largura e cor", () => {
    setPart("tema", "escuro");
    setPart("cor", "verde");
    expect(shareUrl(getLeitura(), { origin: "https://exemplo.com", pathname: "/blog/um-post" })).toBe(
      "https://exemplo.com/blog/um-post?skin=escuro-normal-media-verde",
    );
  });
});

// public/theme-init.js roda antes de pintar; testado como o navegador o executa
describe("theme-init.js (leitura)", () => {
  const script = read("../../public/theme-init.js");
  const run = (path = "/blog/um-post") => {
    window.history.replaceState(null, "", path);
    new Function(script)();
  };

  beforeEach(() => vi.spyOn(document, "write").mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it("cresceu no máximo 2 KB (eram 2446 bytes)", () => {
    expect(new TextEncoder().encode(script).length).toBeLessThanOrEqual(2446 + 2048);
  });

  it("sem escolha, não põe atributo nenhum", () => {
    run();
    expect(root.hasAttribute("data-tam") || root.hasAttribute("data-larg") || root.hasAttribute("data-cor")).toBe(false);
  });

  it("aplica o que está salvo, antes de pintar", () => {
    localStorage.setItem("leitura", "grande-larga-verde");
    run();
    expect(root.getAttribute("data-tam")).toBe("grande");
    expect(root.getAttribute("data-larg")).toBe("larga");
    expect(root.getAttribute("data-cor")).toBe("verde");
  });

  it("?skin= aplica tema e atributos só na visita (nada vai para o localStorage)", () => {
    run("/blog/um-post?skin=escuro-maior-estreita-violeta");
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.getAttribute("data-tam")).toBe("maior");
    expect(root.getAttribute("data-cor")).toBe("violeta");
    expect(sessionStorage.getItem("leitura-visita")).toBe("escuro-maior-estreita-violeta");
    expect(localStorage.getItem("leitura")).toBeNull();
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("a visita vale sobre o que o leitor salvou, e o JS do app concorda com o theme-init", () => {
    localStorage.setItem("leitura", "grande-larga-verde");
    localStorage.setItem("theme", "light");
    run("/blog/um-post?skin=escuro-normal-media-azul");
    expect(root.getAttribute("data-cor")).toBe("azul");
    expect(root.hasAttribute("data-tam")).toBe(false);
    expect(getLeitura()).toMatchObject({ visita: true, tema: "escuro", cor: "azul" });
  });

  it("?skin= inválido é ignorado", () => {
    run("/blog/um-post?skin=escuro-grande-media-vermelho");
    expect(sessionStorage.getItem("leitura-visita")).toBeNull();
    expect(root.hasAttribute("data-cor")).toBe(false);
  });

  it("no /admin não aplica nada", () => {
    localStorage.setItem("leitura", "grande-larga-verde");
    run("/admin/posts?skin=escuro-maior-estreita-violeta");
    expect(root.hasAttribute("data-tam")).toBe(false);
    expect(sessionStorage.getItem("leitura-visita")).toBeNull();
  });

  it("recurso desligado: não aplica", () => {
    localStorage.setItem("leitura", "grande-larga-verde");
    localStorage.setItem("site-features", JSON.stringify({ skins: false }));
    run();
    expect(root.hasAttribute("data-tam")).toBe(false);
  });

  it("Jornal: só a largura", () => {
    localStorage.setItem("skin", "jornal");
    localStorage.setItem("leitura", "grande-larga-verde");
    run();
    expect(root.getAttribute("data-larg")).toBe("larga");
    expect(root.hasAttribute("data-tam")).toBe(false);
    expect(root.hasAttribute("data-cor")).toBe(false);
  });
});

// WCAG 2.x: texto >= 4,5:1; borda e anel de foco (não texto) >= 3:1, nos dois temas
describe("cores de destaque: contraste AA", () => {
  const css = read("../styles/leitura.css");
  const brand = read("../styles/relatorio.css");
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const scale = (block, step) => block.match(new RegExp(`--b-${step}: (\\d+) (\\d+) (\\d+);`)).slice(1).map(Number);
  const blocks = Object.fromEntries(
    [...css.matchAll(/html\.relatorio\[data-cor="(\w+)"\] \{([^}]*)\}/g)].map((m) => [m[1], m[2]]),
  );
  blocks.tijolo = brand.slice(brand.indexOf("--b-50:"));
  const PAPEL = rgb("#F4F1EA");
  const BRANCO = rgb("#FFFFFF");
  const TINTA = rgb("#141B24");
  const SUPERFICIE = rgb("#1C2733");

  it("são exatamente 5 opções, todas com escala", () => {
    expect(CORES).toHaveLength(5);
    expect(Object.keys(blocks).sort()).toEqual(CORES.map((c) => c.value).sort());
  });

  it.each(CORES.map((c) => c.value))("%s: link, botão e borda passam nos dois temas", (cor) => {
    const b = blocks[cor];
    const texto = scale(b, 600); // link e botão no claro
    const textoEscuro = scale(b, 400); // link e botão no escuro
    const borda = scale(b, 500); // contorno, citação, amostra
    // claro: link no papel e no branco; botão = texto branco sobre o degrau 600
    expect(ratio(texto, PAPEL)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(texto, BRANCO)).toBeGreaterThanOrEqual(4.5);
    // escuro: link na tinta e na superfície; botão = tinta sobre o degrau 400
    expect(ratio(textoEscuro, TINTA)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(textoEscuro, SUPERFICIE)).toBeGreaterThanOrEqual(4.5);
    // borda (3:1) nos quatro fundos
    for (const fundo of [PAPEL, BRANCO, TINTA, SUPERFICIE]) expect(ratio(borda, fundo)).toBeGreaterThanOrEqual(3);
  });

  it("a amostra de cada opção é o degrau 500 da escala", () => {
    for (const { value, swatch } of CORES) {
      const [r, g, b] = scale(blocks[value], 500);
      const hex = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
      // a escala é gerada em HSL e arredondada: a amostra pode diferir em 1 por canal
      expect(rgb(swatch).every((v, i) => Math.abs(v - rgb(hex)[i]) <= 1)).toBe(true);
    }
  });
});

describe("personalizador no post", () => {
  const open = async () => {
    render(<Leitura />);
    fireEvent.click(screen.getByRole("button", { name: /Personalizar a leitura|Skin de um link/ }));
    return screen.findByRole("region", { name: /Personalizar a leitura/ });
  };

  it("fechado, só há o botão: o painel nem foi baixado", () => {
    render(<Leitura />);
    const button = screen.getByRole("button", { name: /Personalizar a leitura/ });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("group", { name: "Tema" })).toBeNull();
  });

  it("abre com grupos rotulados e registra skin_open", async () => {
    await open();
    expect(trackEvent).toHaveBeenCalledWith("skin_open");
    for (const name of ["Tema", "Tamanho do texto", "Largura da coluna", "Cor de destaque"]) {
      expect(screen.getByRole("group", { name })).toBeTruthy();
    }
    expect(screen.getAllByRole("radio", { name: /Tijolo|Azul|Verde|Violeta|Grafite/ })).toHaveLength(5);
  });

  it("escolher registra skin_change com a parte e o valor", async () => {
    await open();
    fireEvent.click(screen.getByRole("radio", { name: "Verde" }));
    expect(localStorage.getItem("leitura")).toBe("normal-media-verde");
    expect(trackEvent).toHaveBeenCalledWith("skin_change", { skin_part: "cor", skin_value: "verde" });
    expect(screen.getByRole("radio", { name: "Verde" }).checked).toBe(true);
  });

  it("copiar o link registra skin_share", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue() } });
    await open();
    fireEvent.click(screen.getByRole("radio", { name: "Escuro" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copiar link" })));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining("?skin=escuro-normal-media-tijolo"));
    expect(trackEvent).toHaveBeenCalledWith("skin_share", { skin_value: "escuro-normal-media-tijolo" });
    expect(screen.getByText(/Link copiado/)).toBeTruthy();
  });

  it("Esc fecha e devolve o foco ao botão", async () => {
    await open();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("region")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Personalizar a leitura/ }));
  });

  it("skin de um link: avisa e oferece guardar ou voltar", async () => {
    captureParam("?skin=escuro-grande-media-verde");
    await open();
    expect(screen.getByText(/só nesta visita/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Usar esta skin" }));
    expect(localStorage.getItem("leitura")).toBe("grande-media-verde");
    expect(screen.queryByRole("button", { name: "Usar esta skin" })).toBeNull();
  });

  it("estilo de época: esconde tema, tamanho e cor; mantém a largura", async () => {
    localStorage.setItem("skin", "jornal");
    root.classList.add("raiz", "jornal");
    await open();
    expect(screen.getByRole("group", { name: "Largura da coluna" })).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Tema" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Tamanho do texto" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Cor de destaque" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Copiar link" })).toBeNull();
  });

  it("recurso de estilos desligado: nem o botão aparece", () => {
    localStorage.setItem("site-features", JSON.stringify({ skins: false }));
    render(<Leitura />);
    expect(screen.queryByRole("button", { name: /Personalizar a leitura/ })).toBeNull();
  });

  it("alvos de 44 px e foco visível no código do painel", () => {
    const panel = read("../components/Leitura/LeituraPanel.jsx");
    expect(panel).toContain("min-h-11 min-w-11");
    expect(panel).toContain("peer-focus-visible:ring-2");
    expect(panel).toContain("motion-safe:transition-colors");
    expect(panel).not.toMatch(/\banimate-|\btransition\b(?!-colors)/);
  });
});
