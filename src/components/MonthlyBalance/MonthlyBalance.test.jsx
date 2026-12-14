import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("../../services/metrics.service", () => ({ default: { monthly: vi.fn() }, METRICS_TIMEOUT_MS: 20000 }));

import MetricsService from "../../services/metrics.service";
import MonthlyBalance from "./index";
import { monthLabel, signed } from "../../utils/subscriberReasons";

const zero = { email: 0, painel: 0, limpeza: 0, "sem-registro": 0 };
const row = (month, n, out, byReason = {}) => ({ month, new: n, unsubscribed: out, byReason: { ...zero, ...byReason }, net: n - out });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("utilitários", () => {
  it("rótulo do mês e sinal do saldo", () => {
    expect(monthLabel("2026-12")).toBe("dez/26");
    expect(monthLabel("2027-01")).toBe("jan/27");
    expect(signed(3)).toBe("+3");
    expect(signed(-2)).toBe("-2");
    expect(signed(0)).toBe("0");
  });
});

describe("Saldo mensal", () => {
  it("resume os 12 meses e mostra a tabela com só os motivos que aparecem", async () => {
    MetricsService.monthly.mockResolvedValue({
      months: [row("2026-10", 5, 1, { email: 1 }), row("2026-11", 2, 4, { email: 1, limpeza: 3 }), row("2026-12", 3, 0)],
    });
    render(<MonthlyBalance />);
    const resumo = await screen.findByText(/12 meses:/);
    expect(resumo.textContent).toMatch(/10 entrada\(s\), 5 saída\(s\), saldo \+5/);
    expect(screen.getByRole("img", { name: /saldo de assinantes por mês/i })).toBeTruthy();

    fireEvent.click(screen.getByText(/ver em tabela/i));
    const table = screen.getByRole("table");
    const headers = within(table).getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual(["Mês", "Entraram", "Saíram", "Link do e-mail", "Limpeza da base", "Saldo"]);
    const nov = within(table).getByText("nov/26").closest("tr");
    expect([...nov.cells].map((c) => c.textContent)).toEqual(["nov/26", "2", "4", "1", "3", "-2"]);
  });

  it("sem movimento: avisa em vez de desenhar barras vazias", async () => {
    MetricsService.monthly.mockResolvedValue({ months: [row("2026-11", 0, 0), row("2026-12", 0, 0)] });
    render(<MonthlyBalance />);
    expect(await screen.findByText(/sem entradas nem saídas/i)).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("erro: avisa e carrega de novo", async () => {
    MetricsService.monthly.mockRejectedValueOnce(new Error("500")).mockResolvedValue({ months: [row("2026-12", 1, 0)] });
    render(<MonthlyBalance />);
    fireEvent.click(await screen.findByRole("button", { name: "Carregar de novo" }));
    expect(await screen.findByText(/12 meses:/)).toBeTruthy();
    expect(MetricsService.monthly).toHaveBeenCalledTimes(2);
  });
});
