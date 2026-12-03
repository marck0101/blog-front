import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
const toast = vi.fn();
vi.mock("../../hooks/useToast", () => ({ useToast: () => toast }));
vi.mock("../../services/cockpit.service", () => ({ default: { getHoje: vi.fn(), saveMeta: vi.fn() } }));

import CockpitService from "../../services/cockpit.service";
import Cockpit from "./Cockpit";

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const tile = (source, ms = 60_000, staleAfterSec = 172_800) => ({ source, updatedAt: ago(ms), staleAfterSec });

const hoje = (over = {}) => ({
  receita: { ...tile("prospect0101", 5 * 60_000), meta: 15000, accumulated: 7000, expected: 7500, pctOfExpected: 93.3, projection: 14000, status: "atencao" },
  prospeccao: { ...tile("prospect0101", 3_600_000), contatos: 30, respostas: 6, reunioes: 2, hasData: true },
  leituras: { ...tile("blog"), staleAfterSec: null, views7d: 120, viewsPrev7d: 100, variacaoPct: 20 },
  inscritos: { ...tile("blog"), staleAfterSec: null, ativos: 42, novosMes: 5 },
  automacoes: {
    ...tile("cockpit"),
    staleAfterSec: null,
    ok: 1,
    rodando: 0,
    atrasada: 1,
    falhou: 1,
    jobs: [
      { job: "blog-cron-daily", label: "Rotina diária do blog", status: "ok", expectedEverySec: 86400, lastRunAt: ago(3_600_000), neverRan: false },
      { job: "prospect-worker", label: "Prospecção (worker)", status: "atrasada", expectedEverySec: 900, lastRunAt: null, neverRan: true },
      { job: "reports-bot", label: "Relatórios (bot)", status: "falhou", lastRunAt: ago(60_000), neverRan: false },
    ],
  },
  acoes: { ...tile("cockpit"), staleAfterSec: null, items: [{ id: "job-reports-bot", title: "Relatórios (bot) falhou", detail: "timeout" }] },
  ...over,
});

const renderPage = async (data) => {
  CockpitService.getHoje.mockResolvedValue(data);
  render(<MemoryRouter initialEntries={["/admin/cockpit"]}><Cockpit /></MemoryRouter>);
  await screen.findByLabelText("Receita do mês");
};

describe("Cockpit: página Hoje", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("mostra os 6 tiles com os números da API", async () => {
    await renderPage(hoje());
    for (const name of ["Receita do mês", "Prospecção da semana", "Leituras do blog (7 dias)", "Inscritos", "Automações", "Precisa de ação"]) {
      expect(screen.getByLabelText(name)).toBeTruthy();
    }
    const receita = within(screen.getByLabelText("Receita do mês"));
    expect(receita.getByText(/7\.000/)).toBeTruthy();
    expect(receita.getByText("93,3%")).toBeTruthy();
    expect(within(screen.getByLabelText("Prospecção da semana")).getByText("30")).toBeTruthy();
    expect(within(screen.getByLabelText("Inscritos")).getByText("42")).toBeTruthy();
    expect(within(screen.getByLabelText("Leituras do blog (7 dias)")).getByText(/20% a mais/)).toBeTruthy();
  });

  it("status em texto e símbolo, não só cor", async () => {
    await renderPage(hoje());
    const receita = screen.getByLabelText("Receita do mês");
    expect(receita.textContent).toContain("▲");
    expect(within(receita).getByText("Atenção")).toBeTruthy();
    const auto = within(screen.getByLabelText("Automações"));
    expect(auto.getByText("Não conectada")).toBeTruthy();
    expect(auto.queryByText("Atrasada")).toBeNull();
    expect(auto.getByText("Falhou")).toBeTruthy();
    expect(auto.getByText("OK")).toBeTruthy();
    expect(auto.getByText(/Ligar esta rotina é o item C1/)).toBeTruthy();
  });

  it("rotina que já deu sinal e parou continua Atrasada; nunca rodou não é atraso", async () => {
    const data = hoje();
    data.automacoes.jobs.push({ job: "x", label: "Rotina X", status: "atrasada", expectedEverySec: 3600, lastRunAt: ago(5 * 3_600_000), neverRan: false });
    await renderPage(data);
    const auto = within(screen.getByLabelText("Automações"));
    expect(auto.getAllByText("Atrasada")).toHaveLength(1);
    expect(auto.getAllByText("Não conectada")).toHaveLength(1);
  });

  it("resumo não conta 'Não conectada' como problema", async () => {
    await renderPage(hoje());
    expect(within(screen.getByLabelText("Automações")).getByText("2 de 3 conectadas · 1 com problema")).toBeTruthy();
  });

  it("mostra último sinal, esperado a cada e link 'ver histórico' para a aba focada na rotina", async () => {
    await renderPage(hoje());
    const auto = within(screen.getByLabelText("Automações"));
    expect(auto.getByText("último sinal: nunca")).toBeTruthy();
    expect(auto.getByText("último sinal: há 1 h")).toBeTruthy();
    expect(auto.getByText("esperado a cada: 15 min")).toBeTruthy();
    expect(auto.getByText("esperado a cada: 24 h")).toBeTruthy();
    const link = auto.getByRole("link", { name: "ver histórico de Prospecção (worker)" });
    expect(link.getAttribute("href")).toBe("/admin/cockpit/automacoes?job=prospect-worker");
  });

  it("cada tile diz a fonte e há quanto tempo atualizou", async () => {
    await renderPage(hoje());
    expect(within(screen.getByLabelText("Receita do mês")).getByText("prospect0101 · atualizado há 5 min")).toBeTruthy();
    expect(within(screen.getByLabelText("Inscritos")).getByText(/blog · atualizado/)).toBeTruthy();
  });

  it("sem retrato: 'sem dados' em receita e prospecção", async () => {
    await renderPage(
      hoje({
        receita: { source: "prospect0101", updatedAt: null, staleAfterSec: 172_800, meta: 15000, accumulated: null, expected: 7500, pctOfExpected: null, projection: null, status: "sem_dados" },
        prospeccao: { source: "prospect0101", updatedAt: null, staleAfterSec: 172_800, contatos: null, respostas: null, reunioes: null, hasData: false },
      })
    );
    const receita = within(screen.getByLabelText("Receita do mês"));
    expect(receita.getAllByText(/Sem dados/).length).toBeGreaterThan(0);
    expect(receita.getByText(/prospect0101 · sem atualização/)).toBeTruthy();
    expect(within(screen.getByLabelText("Prospecção da semana")).getByText("Sem dados de prospecção")).toBeTruthy();
  });

  it("retrato com mais de 2x o esperado fica acinzentado e avisa", async () => {
    await renderPage(hoje({ prospeccao: { ...tile("prospect0101", 3 * 86_400_000), contatos: 1, respostas: 1, reunioes: 1, hasData: true } }));
    const stale = screen.getByLabelText("Prospecção da semana");
    expect(stale.getAttribute("data-stale")).toBe("true");
    expect(stale.textContent).toContain("desatualizado");
    expect(screen.getByLabelText("Receita do mês").getAttribute("data-stale")).toBeNull();
  });

  it("precisa de ação lista os itens; vazio mostra 'Nada pendente'", async () => {
    await renderPage(hoje());
    expect(within(screen.getByLabelText("Precisa de ação")).getByText(/Relatórios \(bot\) falhou/)).toBeTruthy();
    cleanup();
    await renderPage(hoje({ acoes: { ...tile("cockpit"), staleAfterSec: null, items: [] } }));
    expect(within(screen.getByLabelText("Precisa de ação")).getByText(/Nada pendente/)).toBeTruthy();
  });

  it("sub-navegação Hoje | Experimentos | Links, com a aba atual marcada", async () => {
    await renderPage(hoje());
    const nav = within(screen.getByRole("navigation", { name: "Cockpit" }));
    expect(nav.getByText("Hoje").getAttribute("aria-current")).toBe("page");
    expect(nav.getByText("Experimentos").getAttribute("href")).toBe("/admin/cockpit/experimentos");
    expect(nav.getByText("Links").getAttribute("href")).toBe("/admin/cockpit/links");
  });

  it("experimentos vencidos aparecem em precisa de ação com link para o quadro", async () => {
    await renderPage(
      hoje({ acoes: { ...tile("cockpit"), staleAfterSec: null, items: [{ id: "experimentos-vencidos", title: "Experimentos rodando: 2 passou do prazo", detail: "Título A, Título B", count: 2 }] } })
    );
    const acoes = within(screen.getByLabelText("Precisa de ação"));
    expect(acoes.getByText(/Experimentos rodando: 2/)).toBeTruthy();
    expect(acoes.getByText("Ver experimentos").getAttribute("href")).toBe("/admin/cockpit/experimentos");
  });

  it("erro da API aparece como alerta", async () => {
    CockpitService.getHoje.mockRejectedValue({ response: { data: { error: "Sessão inválida" } } });
    render(<MemoryRouter initialEntries={["/admin/cockpit"]}><Cockpit /></MemoryRouter>);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
  });
});

describe("Cockpit Hoje: editar a meta mensal", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const openEditor = async () => {
    await renderPage(hoje());
    const tile = within(screen.getByLabelText("Receita do mês"));
    fireEvent.click(tile.getByRole("button", { name: "Editar meta" }));
    return tile;
  };

  it("pede confirmação com antes → depois, salva e recarrega", async () => {
    CockpitService.saveMeta.mockResolvedValue(20000);
    const tile = await openEditor();
    fireEvent.change(tile.getByLabelText("Meta mensal (R$)"), { target: { value: "20.000" } });
    fireEvent.click(tile.getByRole("button", { name: "Salvar" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    expect(dialog.getByText("Mudar a meta mensal?")).toBeTruthy();
    expect(dialog.getByText(/15\.000/)).toBeTruthy();
    expect(dialog.getByText(/20\.000/)).toBeTruthy();
    expect(CockpitService.saveMeta).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole("button", { name: "Salvar meta" }));
    await waitFor(() => expect(CockpitService.saveMeta).toHaveBeenCalledWith(20000));
    await waitFor(() => expect(CockpitService.getHoje).toHaveBeenCalledTimes(2));
    expect(toast).toHaveBeenCalledWith("Meta mensal salva", "success");
  });

  it("cancelar a confirmação não salva", async () => {
    const tile = await openEditor();
    fireEvent.change(tile.getByLabelText("Meta mensal (R$)"), { target: { value: "18000" } });
    fireEvent.click(tile.getByRole("button", { name: "Salvar" }));
    fireEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(CockpitService.saveMeta).not.toHaveBeenCalled();
  });

  it("valor inválido ou igual ao atual avisa e não abre a confirmação", async () => {
    const tile = await openEditor();
    const input = tile.getByLabelText("Meta mensal (R$)");
    fireEvent.change(input, { target: { value: "dez mil" } });
    fireEvent.click(tile.getByRole("button", { name: "Salvar" }));
    expect(tile.getByRole("alert").textContent).toMatch(/Use só números/);
    fireEvent.change(input, { target: { value: "15000" } });
    fireEvent.click(tile.getByRole("button", { name: "Salvar" }));
    expect(tile.getByRole("alert").textContent).toMatch(/igual à meta atual/);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("erro da API vira aviso e mantém o formulário aberto", async () => {
    CockpitService.saveMeta.mockRejectedValue(new Error("falhou"));
    const tile = await openEditor();
    fireEvent.change(tile.getByLabelText("Meta mensal (R$)"), { target: { value: "1" } });
    fireEvent.click(tile.getByRole("button", { name: "Salvar" }));
    fireEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Salvar meta" }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.any(String), "error"));
    expect(tile.getByLabelText("Meta mensal (R$)")).toBeTruthy();
    expect(CockpitService.getHoje).toHaveBeenCalledTimes(1);
  });
});
