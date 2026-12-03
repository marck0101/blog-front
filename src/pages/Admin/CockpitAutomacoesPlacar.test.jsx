import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

const toast = vi.fn();
vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
vi.mock("../../hooks/useToast", () => ({ useToast: () => toast }));
vi.mock("../../services/cockpit.service", () => ({
  default: { getAutomacoes: vi.fn(), getPlacar: vi.fn(), savePlacarMetas: vi.fn(), updateJob: vi.fn() },
}));

import CockpitService from "../../services/cockpit.service";
import CockpitAutomacoes from "./CockpitAutomacoes";
import CockpitPlacar from "./CockpitPlacar";
import { duration } from "../../utils/cockpit";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const run = (i, status = "ok") => ({ status, startedAt: new Date(Date.UTC(2026, 10, 27, 12, 0, i)).toISOString(), finishedAt: null, durationMs: 1500 + i, items: i, error: status === "fail" ? "timeout" : null });
const job = (over) => ({ job: "x", label: "Rotina X", status: "ok", expectedEverySec: 86400, graceSec: 3600, lastRunAt: new Date().toISOString(), neverRan: false, lastError: null, runs: [run(1)], ...over });

describe("Cockpit: Automações", () => {
  it("mostra status por texto e símbolo, últimas execuções e duração", async () => {
    CockpitService.getAutomacoes.mockResolvedValue({
      jobs: [
        job({ job: "a", label: "Rotina A", runs: Array.from({ length: 10 }, (_, i) => run(i)) }),
        job({ job: "b", label: "Rotina B", status: "falhou", lastError: "timeout", runs: [run(1, "fail")] }),
        job({ job: "c", label: "Rotina C", status: "atrasada", runs: [] }),
        job({ job: "d", label: "Rotina D", status: "nunca_rodou", neverRan: true, lastRunAt: null, runs: [] }),
      ],
    });
    render(<MemoryRouter><CockpitAutomacoes /></MemoryRouter>);
    const a = within(await screen.findByLabelText("Rotina A"));
    expect(a.getAllByText("OK").length).toBeGreaterThan(0); // status da rotina e das execuções
    expect(a.getAllByRole("row")).toHaveLength(11); // cabeçalho + 10
    expect(a.getAllByText("1,5 s").length).toBeGreaterThan(0);
    expect(within(screen.getByLabelText("Rotina B")).getByText("Falhou", { selector: "span" })).toBeTruthy();
    expect(within(screen.getByLabelText("Rotina C")).getByText("Atrasada")).toBeTruthy();
    const d = within(screen.getByLabelText("Rotina D"));
    expect(d.getByText("Não conectada")).toBeTruthy();
    expect(d.queryByText("Atrasada")).toBeNull();
    expect(d.getByText(/Ligar esta rotina é o item C1/)).toBeTruthy();
    expect(d.getByText(/Último sinal: nunca/)).toBeTruthy();
    expect(a.getByText(/Esperado a cada 24 h/)).toBeTruthy();
  });

  it("?job= destaca e foca a rotina do link 'ver histórico'", async () => {
    CockpitService.getAutomacoes.mockResolvedValue({ jobs: [job({ job: "a", label: "Rotina A" }), job({ job: "b", label: "Rotina B" })] });
    render(<MemoryRouter initialEntries={["/admin/cockpit/automacoes?job=b"]}><CockpitAutomacoes /></MemoryRouter>);
    const b = await screen.findByLabelText("Rotina B");
    expect(b.getAttribute("data-focused")).toBe("true");
    expect(document.activeElement).toBe(b);
    expect(screen.getByLabelText("Rotina A").getAttribute("data-focused")).toBeNull();
  });

  it("não usa cores de semáforo", async () => {
    CockpitService.getAutomacoes.mockResolvedValue({ jobs: [job({ status: "falhou" }), job({ job: "y", status: "atrasada" })] });
    const { container } = render(<MemoryRouter><CockpitAutomacoes /></MemoryRouter>);
    await screen.findAllByLabelText("Rotina X");
    expect(container.innerHTML).not.toMatch(/(green|amber|red|yellow)-\d/);
  });

  it("formata duração", () => {
    expect(duration(400)).toBe("400 ms");
    expect(duration(90000)).toBe("1 min 30 s");
    expect(duration(null)).toBe("—");
  });
});

const serie = (value, status) => Array.from({ length: 13 }, (_, i) => ({ week: `2026-W${36 + i}`, start: "2026-11-23", end: "2026-11-29", current: i === 12, value, status }));
const placar = () => ({
  weeks: serie(0, "x"),
  numeros: [
    { key: "contatos_semana", label: "Contatos", unit: "n", meta: 20, current: { value: 12, status: "abaixo" }, previous: { value: 25 }, serie: serie(12, "abaixo") },
    { key: "receita_mes", label: "Receita do mês (R$)", unit: "brl", meta: null, current: { value: 4000, status: "sem_meta" }, previous: { value: null }, serie: serie(4000, "sem_meta") },
  ],
});

describe("Cockpit: Placar", () => {
  it("mostra números, situação em texto e as 13 semanas", async () => {
    CockpitService.getPlacar.mockResolvedValue(placar());
    render(<MemoryRouter><CockpitPlacar /></MemoryRouter>);
    const table = within((await screen.findByRole("table", { name: /Números da semana atual/ })));
    expect(table.getByText("Abaixo da meta")).toBeTruthy();
    expect(table.getByText("Sem meta")).toBeTruthy();
    expect(screen.getByLabelText("Meta semanal de Contatos").value).toBe("20");
    const card = within(screen.getByRole("article", { name: "Contatos, 13 semanas" }));
    expect(card.getByRole("img", { name: /Contatos: de 12 a 12 nas últimas 13 semanas; meta semanal 20/ })).toBeTruthy();
    expect(card.getByText("meta 20")).toBeTruthy();
    const details = card.getByText("Ver tabela").closest("details");
    expect(within(details).getAllByRole("row")).toHaveLength(14);
    // Sem meta: sem linha de meta
    const receita = within(screen.getByRole("article", { name: "Receita do mês (R$), 13 semanas" }));
    expect(receita.queryByText(/^meta /)).toBeNull();
  });

  it("mostra o aviso do Search Console sem número e aceita meta nos números de e-mail", async () => {
    const p = placar();
    p.numeros.push({ key: "aberturas_email", label: "Aberturas de e-mail", unit: "n", meta: 30, current: { value: 12, status: "abaixo" }, previous: { value: 9 }, serie: serie(12, "abaixo") });
    CockpitService.getPlacar.mockResolvedValue(p);
    render(<MemoryRouter><CockpitPlacar /></MemoryRouter>);
    expect(await screen.findByText("Search Console: aguardando acesso")).toBeTruthy();
    expect(screen.getByLabelText("Meta semanal de Aberturas de e-mail").value).toBe("30");
    expect(screen.queryByText(/impressões:/i)).toBeNull();
  });

  it("salva só a meta alterada; campo vazio apaga; negativo bloqueia", async () => {
    CockpitService.getPlacar.mockResolvedValue(placar());
    CockpitService.savePlacarMetas.mockResolvedValue({});
    render(<MemoryRouter><CockpitPlacar /></MemoryRouter>);
    const field = await screen.findByLabelText("Meta semanal de Contatos");
    const button = screen.getByRole("button", { name: "Salvar metas" });
    expect(button.disabled).toBe(true);

    fireEvent.change(field, { target: { value: "-3" } });
    expect(screen.getByRole("alert").textContent).toMatch(/sem sinal de menos/);
    expect(button.disabled).toBe(true);

    fireEvent.change(field, { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Meta semanal de Receita do mês (R$)"), { target: { value: "2500,5" } });
    fireEvent.click(button);
    await waitFor(() => expect(CockpitService.savePlacarMetas).toHaveBeenCalledWith({ contatos_semana: null, receita_mes: 2500.5 }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("Metas salvas", "success"));
  });
});

describe("Cockpit: Automações, editar agenda", () => {
  const openEditor = async () => {
    CockpitService.getAutomacoes.mockResolvedValue({ jobs: [job({ job: "a", label: "Rotina A" })] });
    render(<MemoryRouter><CockpitAutomacoes /></MemoryRouter>);
    const card = within(await screen.findByLabelText("Rotina A"));
    fireEvent.click(card.getByRole("button", { name: "Editar agenda de Rotina A" }));
    return within(card.getByRole("form", { name: "Agenda de Rotina A" }));
  };

  it("abre com a agenda atual nas unidades certas", async () => {
    const form = await openEditor();
    expect(form.getByLabelText("Nome").value).toBe("Rotina A");
    expect(form.getByLabelText("Esperado a cada: quantidade").value).toBe("1");
    expect(form.getByLabelText("Esperado a cada: unidade").value).toBe("d");
    expect(form.getByLabelText("Folga: quantidade").value).toBe("1");
    expect(form.getByLabelText("Folga: unidade").value).toBe("h");
  });

  it("confirma o antes → depois e manda só o que mudou", async () => {
    CockpitService.updateJob.mockResolvedValue({});
    const form = await openEditor();
    fireEvent.change(form.getByLabelText("Esperado a cada: quantidade"), { target: { value: "12" } });
    fireEvent.change(form.getByLabelText("Esperado a cada: unidade"), { target: { value: "h" } });
    fireEvent.click(form.getByRole("button", { name: "Salvar" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    expect(dialog.getByText("Esperado a cada")).toBeTruthy();
    expect(dialog.getByText("24 h")).toBeTruthy();
    expect(dialog.getByText("12 h")).toBeTruthy();
    expect(dialog.queryByText("Folga")).toBeNull();
    fireEvent.click(dialog.getByRole("button", { name: "Salvar rotina" }));
    await waitFor(() => expect(CockpitService.updateJob).toHaveBeenCalledWith("a", { expectedEverySec: 43200 }));
    await waitFor(() => expect(CockpitService.getAutomacoes).toHaveBeenCalledTimes(2));
    expect(toast).toHaveBeenCalledWith("Agenda da rotina salva", "success");
  });

  it("sem mudança avisa; fora do limite mostra o erro no campo", async () => {
    const form = await openEditor();
    fireEvent.click(form.getByRole("button", { name: "Salvar" }));
    expect(form.getByRole("status").textContent).toBe("Nada mudou.");
    fireEvent.change(form.getByLabelText("Esperado a cada: quantidade"), { target: { value: "0" } });
    fireEvent.click(form.getByRole("button", { name: "Salvar" }));
    expect(form.getByRole("alert").textContent).toMatch(/1 minuto e 31 dias/);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(CockpitService.updateJob).not.toHaveBeenCalled();
  });

  it("Cancelar fecha o formulário sem salvar", async () => {
    const form = await openEditor();
    fireEvent.click(form.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("form", { name: "Agenda de Rotina A" })).toBeNull();
    expect(screen.getByRole("button", { name: "Editar agenda de Rotina A" })).toBeTruthy();
  });
});
