import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
vi.mock("../../services/performance.service", () => ({ default: { overview: vi.fn(), quaseLa: vi.fn(), funilNewsletter: vi.fn(), saudeTecnica: vi.fn(), refresh: vi.fn() } }));

import PerformanceService from "../../services/performance.service";
import Performance from "./Performance";
import { formatCls, formatDuration, formatMs, refreshMessage, variation } from "../../utils/performance";

// Saúde técnica fora do foco da maioria dos testes: nada configurado
beforeEach(() => {
  PerformanceService.saudeTecnica.mockResolvedValue({ configurado: false, campoConfigurado: false, estrategia: "mobile", intervaloDias: 7, paginas: [] });
});

const totals = (o = {}) => ({
  views: 0, sessions: 0, users: 0, engagementSeconds: 0, keyEvents: 0, leads: 0,
  clicks: 0, impressions: 0, ctr: 0, position: 0, leituras: 0, favoritos: 0, ...o,
});

const withData = (days = 30) => ({
  days,
  periodo: { inicio: "2026-11-02", fim: "2026-12-01" },
  periodoAnterior: { inicio: "2026-10-03", fim: "2026-11-01" },
  resumo: {
    atual: totals({ users: 100, views: 150, engagementSeconds: 12500, leads: 6, clicks: 30, impressions: 600, ctr: 0.05 }),
    anterior: totals({ users: 80, views: 200, engagementSeconds: 8000, leads: 0, clicks: 30 }),
  },
  porCategoria: [
    { category: "tecnologia", label: "Tecnologia", posts: 2, ...totals({ views: 14, clicks: 4, leituras: 11, favoritos: 3 }) },
    { category: "design", label: "Design", posts: 1, ...totals({ views: 90, clicks: 20, leituras: 5, favoritos: 1 }) },
  ],
  porPost: [
    { _id: "p1", title: "Post Alfa", slug: "alfa", category: "tecnologia", ...totals({ views: 10, clicks: 3, impressions: 100, position: 8.5, leituras: 10, favoritos: 3 }) },
    { _id: "p2", title: "Post Beta", slug: "beta", category: "design", ...totals({ views: 90, clicks: 20, impressions: 400, position: 4, leituras: 5, favoritos: 1 }) },
    { _id: "p3", title: "Sem Google", slug: "sem", category: "design", ...totals() },
  ],
  ultimaColeta: "2026-12-01T09:00:00.000Z",
});

const empty = () => ({
  ...withData(),
  resumo: { atual: totals(), anterior: totals() },
  porCategoria: [{ category: "design", label: "Design", posts: 0, ...totals() }],
  porPost: [],
  ultimaColeta: null,
});

const renderPage = () => render(<MemoryRouter><Performance /></MemoryRouter>);
const postTitles = () => within(screen.getByRole("table", { name: "Desempenho por post" })).getAllByRole("link").map((a) => a.textContent.replace(" (editar)", ""));

describe("Admin: Desempenho", () => {
  beforeEach(() => {
    localStorage.clear();
    // Seções do Google fora do foco destes testes: sem configuração
    PerformanceService.quaseLa.mockResolvedValue({ configurado: false, janela: null, limiares: null, itens: [], ultimaColeta: null });
    PerformanceService.funilNewsletter.mockResolvedValue({ configurado: false });
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("mostra o carregamento antes da resposta", () => {
    PerformanceService.overview.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByText("Carregando desempenho…")).toBeTruthy();
  });

  it("sem coleta (ultimaColeta nula): explica o que falta e não parece erro", async () => {
    PerformanceService.overview.mockResolvedValue(empty());
    renderPage();
    expect(await screen.findByText("A coleta do Google ainda não está ligada")).toBeTruthy();
    expect(screen.getByText(/conta de serviço do Google/)).toBeTruthy();
    expect(screen.getByText(/OPERACAO\.md/)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("com dados: resumo com variação ao período anterior e tabelas", async () => {
    PerformanceService.overview.mockResolvedValue(withData());
    renderPage();
    expect(await screen.findByText("Visitantes")).toBeTruthy();
    expect(screen.queryByText("A coleta do Google ainda não está ligada")).toBeNull();
    expect(screen.getAllByText(/\+25% vs\. período anterior/)).toHaveLength(2); // visitantes 80 -> 100 e tempo médio 100s -> 125s
    expect(screen.getByText(/-25% vs\. período anterior/)).toBeTruthy(); // visualizações 200 -> 150
    expect(screen.getByText("novo no período")).toBeTruthy(); // assinaturas 0 -> 6
    expect(screen.getByText("2min 05s")).toBeTruthy(); // 12500s / 100 visitantes
    expect(screen.getByRole("table", { name: "Desempenho por categoria" })).toBeTruthy();
    expect(postTitles()).toEqual(["Post Beta", "Post Alfa", "Sem Google"]); // padrão: mais visualizações
  });

  it("trocar o período refaz a busca com 90 e 365", async () => {
    PerformanceService.overview.mockImplementation(async (d) => withData(d));
    renderPage();
    await screen.findByText("Visitantes");
    expect(PerformanceService.overview).toHaveBeenLastCalledWith(30);

    fireEvent.click(screen.getByRole("button", { name: "90 dias" }));
    await waitFor(() => expect(PerformanceService.overview).toHaveBeenLastCalledWith(90));
    await screen.findByText("Visitantes");

    fireEvent.click(screen.getByRole("button", { name: "12 meses" }));
    await waitFor(() => expect(PerformanceService.overview).toHaveBeenLastCalledWith(365));
  });

  it("ordena a tabela de posts pelo cabeçalho", async () => {
    PerformanceService.overview.mockResolvedValue(withData());
    renderPage();
    await screen.findByText("Visitantes");
    const table = screen.getByRole("table", { name: "Desempenho por post" });

    fireEvent.click(within(table).getByRole("button", { name: /^Cliques/ })); // 1º clique: maior primeiro
    expect(postTitles()).toEqual(["Post Beta", "Post Alfa", "Sem Google"]);

    fireEvent.click(within(table).getByRole("button", { name: /^Post/ })); // nome A-Z
    expect(postTitles()).toEqual(["Post Alfa", "Post Beta", "Sem Google"]);

    fireEvent.click(within(table).getByRole("button", { name: /^Favoritos/ }));
    fireEvent.click(within(table).getByRole("button", { name: /^Favoritos/ })); // 2º clique: menor primeiro
    expect(postTitles()[0]).toBe("Sem Google");
  });

  it("ordena a tabela de categorias", async () => {
    PerformanceService.overview.mockResolvedValue(withData());
    renderPage();
    await screen.findByText("Visitantes");
    const table = screen.getByRole("table", { name: "Desempenho por categoria" });
    const names = () => within(table).getAllByRole("row").slice(1).map((r) => r.firstChild.textContent);
    expect(names()).toEqual(["Design", "Tecnologia"]);
    fireEvent.click(within(table).getByRole("button", { name: /^Categoria/ }));
    expect(names()).toEqual(["Design", "Tecnologia"]); // A-Z
    fireEvent.click(within(table).getByRole("button", { name: /^Categoria/ }));
    expect(names()).toEqual(["Tecnologia", "Design"]); // Z-A
  });

  it("cada post tem link para editar", async () => {
    PerformanceService.overview.mockResolvedValue(withData());
    renderPage();
    await screen.findByText("Visitantes");
    const link = screen.getByRole("link", { name: /Post Alfa/ });
    expect(link.getAttribute("href")).toBe("/admin/posts/p1");
  });

  it("erro da API: alerta no padrão do painel e 'Tentar de novo' refaz a chamada", async () => {
    PerformanceService.overview.mockRejectedValueOnce(new Error("500")).mockResolvedValue(withData());
    renderPage();
    expect(await screen.findByText("Não foi possível carregar o desempenho.")).toBeTruthy();
    expect(screen.getByRole("alert")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Visitantes")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(PerformanceService.overview).toHaveBeenCalledTimes(2);
  });

  it("timeout: avisa que demorou demais", async () => {
    PerformanceService.overview.mockRejectedValue(Object.assign(new Error("timeout"), { code: "ECONNABORTED" }));
    renderPage();
    expect(await screen.findByText("O desempenho demorou demais para responder.")).toBeTruthy();
  });
});

const quaseLa = (o = {}) => ({
  configurado: true,
  janela: { inicio: "2026-11-03", fim: "2026-11-30" },
  limiares: { posicaoMin: 4, posicaoMax: 20, impressoesMin: 50 },
  itens: [
    { query: "como medir seo", pagePath: "/blog/alfa", post: { _id: "p1", title: "Post Alfa", slug: "alfa", category: "tecnologia" }, clicks: 12, impressions: 1500, ctr: 0.008, position: 7.25 },
    { query: "design de blog", pagePath: "/blog/beta", post: { _id: "p2", title: "Post Beta", slug: "beta", category: "design" }, clicks: 3, impressions: 80, ctr: 0.0375, position: 12 },
  ],
  ultimaColeta: "2026-12-01T09:00:00.000Z",
  ...o,
});

const funil = (o = {}) => ({
  configurado: true,
  days: 30,
  periodo: { inicio: "2026-11-02", fim: "2026-12-01" },
  etapas: { ctaClicks: 1200, formStarts: 300, leads: 45 },
  taxas: { cliqueParaFormulario: 0.25, formularioParaLead: 0.15, cliqueParaLead: 0.0375 },
  assinantes: { novosPeloSite: 48, novosTotal: 60 },
  diferenca: 3,
  ...o,
});

describe("Desempenho: Quase lá no Google", () => {
  beforeEach(() => {
    localStorage.clear();
    PerformanceService.overview.mockResolvedValue(withData());
    PerformanceService.funilNewsletter.mockResolvedValue(funil());
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("Google não configurado", async () => {
    PerformanceService.quaseLa.mockResolvedValue(quaseLa({ configurado: false, janela: null, itens: [], ultimaColeta: null }));
    renderPage();
    const section = (await screen.findByRole("heading", { name: "Quase lá no Google" })).closest("section");
    expect(await within(section).findByText(/^Google ainda não configurado/)).toBeTruthy();
    expect(screen.queryByRole("table", { name: "Quase lá no Google" })).toBeNull();
  });

  it("primeira coleta pendente (ultimaColeta ou janela nula)", async () => {
    PerformanceService.quaseLa.mockResolvedValue(quaseLa({ janela: null, itens: [], ultimaColeta: null }));
    renderPage();
    const section = (await screen.findByRole("heading", { name: "Quase lá no Google" })).closest("section");
    expect(await within(section).findByText(/^Primeira coleta pendente/)).toBeTruthy();

    cleanup();
    PerformanceService.quaseLa.mockResolvedValue(quaseLa({ janela: null }));
    renderPage();
    const again = (await screen.findByRole("heading", { name: "Quase lá no Google" })).closest("section");
    expect(await within(again).findByText(/^Primeira coleta pendente/)).toBeTruthy();
  });

  it("com dados: tabela em pt-BR, janela e limiares no subtítulo", async () => {
    PerformanceService.quaseLa.mockResolvedValue(quaseLa());
    renderPage();
    const table = await screen.findByRole("table", { name: "Quase lá no Google" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((r) => r.firstChild.textContent)).toEqual(["como medir seo", "design de blog"]);
    expect(within(rows[0]).getByText("1.500")).toBeTruthy();
    expect(within(rows[0]).getByText("0,8%")).toBeTruthy();
    expect(within(rows[0]).getByText("7,3")).toBeTruthy();
    expect(screen.getByText(/entre as posições 4 e 20 do Google, com 50 impressões ou mais · 03\/11\/2026 a 30\/11\/2026/)).toBeTruthy();
  });

  it("'Editar post' leva ao editor do post", async () => {
    PerformanceService.quaseLa.mockResolvedValue(quaseLa());
    renderPage();
    const table = await screen.findByRole("table", { name: "Quase lá no Google" });
    const links = within(table).getAllByRole("link", { name: /Editar post/ });
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/admin/posts/p1", "/admin/posts/p2"]);
  });

  it("sem buscas na faixa", async () => {
    PerformanceService.quaseLa.mockResolvedValue(quaseLa({ itens: [] }));
    renderPage();
    expect(await screen.findByText("Nenhuma busca nessa faixa no momento.")).toBeTruthy();
  });

  it("erro só nesta seção não derruba a página", async () => {
    PerformanceService.quaseLa.mockRejectedValue(new Error("500"));
    renderPage();
    expect(await screen.findByText("Não foi possível carregar as buscas do Google.")).toBeTruthy();
    expect(screen.getByText("Visitantes")).toBeTruthy();
  });
});

describe("Desempenho: funil da newsletter", () => {
  beforeEach(() => {
    localStorage.clear();
    PerformanceService.overview.mockImplementation(async (d) => withData(d));
    PerformanceService.quaseLa.mockResolvedValue(quaseLa());
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const funnelSection = async () => (await screen.findByRole("heading", { name: "Funil da newsletter" })).closest("section");

  it("Google não configurado", async () => {
    PerformanceService.funilNewsletter.mockResolvedValue(funil({ configurado: false }));
    renderPage();
    const section = await funnelSection();
    expect(await within(section).findByText(/^Google ainda não configurado/)).toBeTruthy();
    expect(within(section).queryByRole("group")).toBeNull();
  });

  it("com dados: etapas, taxas e diferença em pt-BR", async () => {
    PerformanceService.funilNewsletter.mockResolvedValue(funil());
    renderPage();
    const section = await funnelSection();
    const steps = await within(section).findByRole("group", { name: "Etapas do funil" });
    expect(within(steps).getByText("1.200")).toBeTruthy();
    expect(within(steps).getByText("25%")).toBeTruthy();
    expect(within(steps).getByText("15%")).toBeTruthy();
    expect(within(section).getByText("3,8%")).toBeTruthy(); // do clique à assinatura
    expect(within(section).getByText("48")).toBeTruthy();
    expect(within(section).getByText(/O banco registrou 3 assinaturas pelo site a mais que o GA4/)).toBeTruthy();
    expect(within(section).getByText(/02\/11\/2026 a 01\/12\/2026/)).toBeTruthy();
  });

  it("taxa nula (etapa anterior zerada) aparece como —", async () => {
    PerformanceService.funilNewsletter.mockResolvedValue(
      funil({
        etapas: { ctaClicks: 0, formStarts: 0, leads: 0 },
        taxas: { cliqueParaFormulario: null, formularioParaLead: null, cliqueParaLead: null },
        assinantes: { novosPeloSite: 0, novosTotal: 2 },
        diferenca: 0,
      })
    );
    renderPage();
    const section = await funnelSection();
    await within(section).findByRole("group", { name: "Etapas do funil" });
    expect(within(section).getAllByText("—")).toHaveLength(3);
    expect(within(section).getByText(/mesmo número de assinaturas/)).toBeTruthy();
  });

  it("diferença negativa: GA4 contou a mais", async () => {
    PerformanceService.funilNewsletter.mockResolvedValue(funil({ diferenca: -1 }));
    renderPage();
    const section = await funnelSection();
    expect(await within(section).findByText(/O GA4 contou 1 assinatura a mais que o banco/)).toBeTruthy();
  });

  it("usa o seletor de período da página", async () => {
    PerformanceService.funilNewsletter.mockImplementation(async (d) => funil({ days: d }));
    renderPage();
    // O funil monta junto com a visão geral e busca num efeito: "Visitantes" pode aparecer
    // antes do efeito rodar (CI lento). Espera a própria chamada, não o texto.
    await screen.findByText("Visitantes");
    await waitFor(() => expect(PerformanceService.funilNewsletter).toHaveBeenLastCalledWith(30));
    fireEvent.click(screen.getByRole("button", { name: "90 dias" }));
    await waitFor(() => expect(PerformanceService.funilNewsletter).toHaveBeenLastCalledWith(90));
    fireEvent.click(screen.getByRole("button", { name: "12 meses" }));
    await waitFor(() => expect(PerformanceService.funilNewsletter).toHaveBeenLastCalledWith(365));
    expect(PerformanceService.quaseLa).toHaveBeenCalledTimes(1); // janela fixa: não refaz
  });
});

const lab = (o = {}) => ({ nota: 72, lcpMs: 2900, cls: 0.05, tbtMs: 350, fcpMs: 1800, inpMs: null, medidoEm: "2026-11-28T15:00:00.000Z", ...o });
const pagina = (o = {}) => ({
  url: "https://example.com/",
  pagePath: "/",
  tipo: "home",
  post: null,
  laboratorio: lab(),
  ultimaTentativa: { em: "2026-11-28T15:00:00.000Z", ok: true, erro: null },
  proximaMedicao: "2026-12-05",
  campo: null,
  campoMotivo: "Poucas visitas nos últimos 28 dias.",
  ...o,
});
const saude = (o = {}) => ({ configurado: true, campoConfigurado: true, estrategia: "mobile", intervaloDias: 7, paginas: [pagina()], ...o });
const campo = (o = {}) => ({
  fonte: "ga4",
  tipo: "media",
  periodo: { inicio: "2026-11-03", fim: "2026-11-30" },
  lcpMs: { media: 2450, amostras: 1200 },
  inpMs: { media: 180, amostras: 340 },
  cls: { media: 0.125, amostras: 1100 },
  ...o,
});

describe("Desempenho: saúde técnica", () => {
  beforeEach(() => {
    localStorage.clear();
    PerformanceService.overview.mockResolvedValue(withData());
    PerformanceService.quaseLa.mockResolvedValue(quaseLa());
    PerformanceService.funilNewsletter.mockResolvedValue(funil());
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const section = async () => (await screen.findByRole("heading", { name: "Saúde técnica" })).closest("section");
  const rows = async () => within(await screen.findByRole("list", { name: "Saúde técnica por página" })).getAllByRole("listitem");

  it("PageSpeed e GA4 não configurados", async () => {
    renderPage();
    const s = await section();
    expect(await within(s).findByText(/^PageSpeed ainda não configurado/)).toBeTruthy();
    expect(within(s).queryByRole("list")).toBeNull();
  });

  it("PageSpeed não configurado, mas com dados dos visitantes", async () => {
    PerformanceService.saudeTecnica.mockResolvedValue(
      saude({ configurado: false, paginas: [pagina({ laboratorio: null, ultimaTentativa: null, proximaMedicao: null, campo: campo(), campoMotivo: null })] })
    );
    renderPage();
    const [row] = await rows();
    expect(within(row).getByText("PageSpeed ainda não configurado.")).toBeTruthy();
    expect(within(row).getByText(/^2,5 s/)).toBeTruthy();
    expect(within(row).queryByText(/Aguardando a primeira medição/)).toBeNull();
  });

  it("aguardando a primeira medição", async () => {
    PerformanceService.saudeTecnica.mockResolvedValue(saude({ paginas: [pagina({ laboratorio: null, ultimaTentativa: null })] }));
    renderPage();
    const [row] = await rows();
    expect(within(row).getByText("Aguardando a primeira medição.")).toBeTruthy();
    expect(within(row).getByText("Próxima medição: 05/12/2026")).toBeTruthy();
  });

  it("laboratório: nota, LCP, CLS, TBT e data da medição em pt-BR", async () => {
    PerformanceService.saudeTecnica.mockResolvedValue(
      saude({ paginas: [pagina(), pagina({ url: "https://example.com/blog/alfa", pagePath: "/blog/alfa", tipo: "post", post: { _id: "p1", title: "Post Alfa", slug: "alfa" }, laboratorio: lab({ nota: 95, lcpMs: 1200, cls: 0 }) })] })
    );
    renderPage();
    const [home, post] = await rows();
    expect(within(home).getByRole("heading", { name: "Home" })).toBeTruthy();
    expect(within(home).getByText("72/100")).toBeTruthy();
    expect(within(home).getByText("2,9 s")).toBeTruthy();
    expect(within(home).getByText("0,05")).toBeTruthy();
    expect(within(home).getByText("350 ms")).toBeTruthy();
    expect(within(home).getByText(/^Medido em 28\/11\/2026/)).toBeTruthy();
    expect(within(home).getByText("Próxima medição: 05/12/2026")).toBeTruthy();
    expect(within(post).getByRole("heading", { name: "Post Alfa" })).toBeTruthy();
    expect(within(post).getByText("95/100")).toBeTruthy();
    expect(within(post).getByText("1,2 s")).toBeTruthy();
    expect(within(post).getByText("0,00")).toBeTruthy();
  });

  it("última tentativa com falha aparece junto da medição anterior", async () => {
    PerformanceService.saudeTecnica.mockResolvedValue(
      saude({ paginas: [pagina({ ultimaTentativa: { em: "2026-11-30T15:00:00.000Z", ok: false, erro: "PageSpeed respondeu 500" } })] })
    );
    renderPage();
    const [row] = await rows();
    expect(within(row).getByText(/^Última tentativa falhou em 30\/11\/2026.*: PageSpeed respondeu 500$/)).toBeTruthy();
    expect(within(row).getByText("72/100")).toBeTruthy();
  });

  it("sem dados dos visitantes: mostra o motivo", async () => {
    PerformanceService.saudeTecnica.mockResolvedValue(saude());
    renderPage();
    const [row] = await rows();
    expect(within(row).getByText("Poucas visitas nos últimos 28 dias.")).toBeTruthy();
    expect(within(row).queryByText(/não é o p75 do Google/)).toBeNull();
  });

  it("dados dos visitantes: média de 28 dias, rotulada como não sendo o p75", async () => {
    PerformanceService.saudeTecnica.mockResolvedValue(saude({ paginas: [pagina({ campo: campo({ inpMs: null }), campoMotivo: null })] }));
    renderPage();
    const [row] = await rows();
    expect(within(row).getByText("Média de 28 dias dos visitantes (não é o p75 do Google) · 03/11/2026 a 30/11/2026")).toBeTruthy();
    expect(within(row).getByText("2,5 s (1.200 amostras)")).toBeTruthy();
    expect(within(row).getByText("0,125 (1.100 amostras)")).toBeTruthy();
    expect(within(row).getByText("—")).toBeTruthy(); // INP sem amostras
  });

  it("erro só nesta seção não derruba a página", async () => {
    PerformanceService.saudeTecnica.mockRejectedValue(new Error("500"));
    renderPage();
    expect(await screen.findByText("Não foi possível carregar a saúde técnica.")).toBeTruthy();
    expect(screen.getByText("Visitantes")).toBeTruthy();
  });
});

describe("Desempenho: formatação", () => {
  it("formatMs e formatCls", () => {
    expect(formatMs(2900)).toBe("2,9 s");
    expect(formatMs(1000)).toBe("1,0 s");
    expect(formatMs(350)).toBe("350 ms");
    expect(formatMs(null)).toBe("—");
    expect(formatCls(0.1)).toBe("0,10");
    expect(formatCls(0.1234)).toBe("0,123");
  });

  it("variation e formatDuration", () => {
    expect(variation(0, 0).text).toBe("sem dados no período anterior");
    expect(variation(5, 5).text).toBe("igual ao período anterior");
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(125)).toBe("2min 05s");
  });
});

describe("Admin: Desempenho, Atualizar agora (PERF-02)", () => {
  beforeEach(() => {
    PerformanceService.quaseLa.mockResolvedValue({ configurado: false, janela: null, limiares: null, itens: [], ultimaColeta: null });
    PerformanceService.funilNewsletter.mockResolvedValue({ configurado: false });
    PerformanceService.overview.mockResolvedValue(withData());
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("roda a coleta, avisa e recarrega o desempenho", async () => {
    PerformanceService.refresh.mockResolvedValue({ status: "ok", ga4: 1, gsc: 1, gscQueries: 0, errors: [], ultimaColeta: "2026-12-03T10:00:00.000Z" });
    renderPage();
    await screen.findByText("Post Alfa");
    expect(PerformanceService.overview).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Atualizar agora" }));
    expect(await screen.findByText("Dados do Google atualizados.")).toBeTruthy();
    expect(PerformanceService.refresh).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(PerformanceService.overview).toHaveBeenCalledTimes(2));
  });

  it("limite atingido: mostra quanto falta e não recarrega", async () => {
    PerformanceService.refresh.mockRejectedValue({ response: { status: 429, headers: { "retry-after": "1500" } } });
    renderPage();
    await screen.findByText("Post Alfa");
    fireEvent.click(screen.getByRole("button", { name: "Atualizar agora" }));
    expect(await screen.findByText(/Tente de novo em 25 min/)).toBeTruthy();
    expect(PerformanceService.overview).toHaveBeenCalledTimes(1);
  });
});

describe("refreshMessage", () => {
  it("cobre configuração ausente, falha parcial e erro de rede", () => {
    expect(refreshMessage(null, { response: { status: 409 } }).text).toMatch(/não está configurado/);
    expect(refreshMessage({ status: "parcial", errors: ["GA4: 403"] }).text).toContain("GA4: 403");
    expect(refreshMessage(null, {}).tone).toBe("error");
  });
});
