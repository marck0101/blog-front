import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
vi.mock("../../components/ContentPerformance", () => ({ default: () => null }));
vi.mock("../../services/metrics.service", () => ({
  default: { overview: vi.fn(), engagement: vi.fn(), monthly: vi.fn(async () => ({ months: [] })) },
  METRICS_TIMEOUT_MS: 20000,
}));

import MetricsService from "../../services/metrics.service";
import Metrics from "./Metrics";

const overview = {
  days: 30,
  audience: { active: 120, members: 8, newSubscribers: 10, unsubscribed: 2, netGrowth: 8, growthRate: 0.07, churnRate: 0.02, weekly: [] },
  sources: { byChannel: [], byLocation: [], byUtmCampaign: [], byPost: [] },
  email: {
    campaigns: 0, delivered: 0, opened: 0, clicked: 0, unsubscribed: 0,
    openRate: null, clickRate: null, clickToOpenRate: null, unsubscribeRate: null,
    perCampaign: [], topLinks: [],
  },
};
const engagement = {
  days: 30,
  totals: { views: 5, favorites: 3, unfavorites: 1, shares: 2, shareVisits: 4 },
  sharesByChannel: [],
  visitsByChannel: [],
  posts: [],
  comments: { total: 0, pending: 0, approved: 0, rejected: 0 },
};

const timeout = () => Object.assign(new Error("timeout of 20000ms exceeded"), { code: "ECONNABORTED" });
const renderPage = () => render(<MemoryRouter><Metrics /></MemoryRouter>);

describe("Admin: Métricas", () => {
  beforeEach(() => {
    MetricsService.monthly.mockResolvedValue({ months: [] });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("mostra os números quando as duas chamadas respondem", async () => {
    MetricsService.overview.mockResolvedValue(overview);
    MetricsService.engagement.mockResolvedValue(engagement);
    renderPage();
    expect(await screen.findByText("Assinantes ativos")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("falha na visão geral: mostra o erro e 'Tentar de novo' refaz as duas chamadas", async () => {
    MetricsService.overview.mockRejectedValueOnce(new Error("500")).mockResolvedValue(overview);
    MetricsService.engagement.mockResolvedValue(engagement);
    renderPage();

    expect(await screen.findByText("Não foi possível carregar as métricas.")).toBeTruthy();
    expect(screen.queryByText("Assinantes ativos")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Assinantes ativos")).toBeTruthy();
    expect(screen.queryByText("Não foi possível carregar as métricas.")).toBeNull();
    expect(MetricsService.overview).toHaveBeenCalledTimes(2);
    expect(MetricsService.engagement).toHaveBeenCalledTimes(2);
  });

  it("timeout: avisa que demorou demais", async () => {
    MetricsService.overview.mockRejectedValue(timeout());
    MetricsService.engagement.mockRejectedValue(timeout());
    renderPage();
    expect(await screen.findByText("As métricas demoraram demais para responder.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
  });

  it("falha só no engajamento: mantém a visão geral e mostra aviso com nova tentativa", async () => {
    MetricsService.overview.mockResolvedValue(overview);
    MetricsService.engagement.mockRejectedValueOnce(new Error("500")).mockResolvedValue(engagement);
    renderPage();

    expect(await screen.findByText("Assinantes ativos")).toBeTruthy();
    expect(await screen.findByText("Não foi possível carregar o engajamento dos leitores.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(screen.queryByText("Não foi possível carregar o engajamento dos leitores.")).toBeNull());
    expect(MetricsService.engagement).toHaveBeenCalledTimes(2);
  });

  it("mostra motivo das saídas e origem/meio da UTM do período", async () => {
    MetricsService.overview.mockResolvedValue({
      ...overview,
      audience: { ...overview.audience, unsubscribedByReason: { email: 3, painel: 1, limpeza: 0, "sem-registro": 2 } },
      sources: { ...overview.sources, byUtmSourceMedium: [{ key: "linkedin / social", count: 4 }] },
    });
    MetricsService.engagement.mockResolvedValue(engagement);
    renderPage();
    expect(await screen.findByText("Por que saíram")).toBeTruthy();
    expect(screen.getByText("Link do e-mail")).toBeTruthy();
    expect(screen.getByText("Pelo painel")).toBeTruthy();
    expect(screen.queryByText("Limpeza da base")).toBeNull();
    expect(screen.getByText(/anteriores à gravação do motivo/)).toBeTruthy();
    expect(screen.getByText("linkedin / social")).toBeTruthy();
    expect(MetricsService.monthly).toHaveBeenCalledWith(12);
  });

  it("resposta antiga sem os campos novos não quebra a página", async () => {
    MetricsService.overview.mockResolvedValue(overview);
    MetricsService.engagement.mockResolvedValue(engagement);
    renderPage();
    expect(await screen.findByText("Nenhum cancelamento no período.")).toBeTruthy();
    expect(screen.getByText("Nenhuma inscrição com UTM no período.")).toBeTruthy();
  });
});
