import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
vi.mock("../../services/performance.service", () => ({ default: { overview: vi.fn() } }));

import PerformanceService from "../../services/performance.service";
import Performance from "./Performance";
import { formatDuration, variation } from "../../utils/performance";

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
  beforeEach(() => localStorage.clear());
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

describe("Desempenho: formatação", () => {
  it("variation e formatDuration", () => {
    expect(variation(0, 0).text).toBe("sem dados no período anterior");
    expect(variation(5, 5).text).toBe("igual ao período anterior");
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(125)).toBe("2min 05s");
  });
});
