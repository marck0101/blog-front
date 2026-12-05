import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import WeekLineChart from "./index";
import { niceMax } from "./scale";

afterEach(cleanup);

const fmt = (v) => v.toLocaleString("pt-BR");
const pts = (values) =>
  values.map((value, i) => ({ label: `${String(i + 1).padStart(2, "0")}/11 a ${String(i + 7).padStart(2, "0")}/11`, value, current: i === values.length - 1, statusText: "Na meta" }));

describe("WeekLineChart", () => {
  it("niceMax arredonda o topo da escala para cima", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(7)).toBe(10);
    expect(niceMax(18)).toBe(20);
    expect(niceMax(21)).toBe(25);
    expect(niceMax(4300)).toBe(5000);
    expect(niceMax(100)).toBe(100);
  });

  it("resume a série no rótulo e a escala cobre a meta", () => {
    render(<WeekLineChart label="Contatos" meta={30} formatValue={fmt} points={pts([5, 12, null, 8])} />);
    const img = screen.getByRole("img");
    expect(img.getAttribute("aria-label")).toMatch(/^Contatos: de 5 a 12 nas últimas 4 semanas; meta semanal 30; semana atual 8\./);
    expect(screen.getByText("meta 30")).toBeTruthy();
    expect(screen.getByText("50")).toBeTruthy(); // topo acima da meta (30 × 1,2 = 36 → 50)
  });

  it("semana sem dado quebra a linha", () => {
    const { container } = render(<WeekLineChart label="X" formatValue={fmt} points={pts([1, 2, null, 4, 5])} />);
    expect(container.querySelectorAll("path")).toHaveLength(2);
  });

  it("setas do teclado mostram cada semana; Esc fecha", () => {
    render(<WeekLineChart label="X" formatValue={fmt} points={pts([3, null, 9])} />);
    const img = screen.getByRole("img");
    fireEvent.keyDown(img, { key: "ArrowRight" });
    expect(screen.getByRole("status").textContent).toBe("3 01/11 a 07/11 · Na meta");
    fireEvent.keyDown(img, { key: "ArrowRight" });
    expect(screen.getByRole("status").textContent).toMatch(/^sem dado 02\/11/);
    fireEvent.keyDown(img, { key: "ArrowRight" });
    fireEvent.keyDown(img, { key: "ArrowRight" }); // não passa da última
    expect(screen.getByRole("status").textContent).toBe("9 03/11 a 09/11 (atual) · Na meta");
    fireEvent.keyDown(img, { key: "Escape" });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("seta para a esquerda sem seleção começa pela última semana", () => {
    render(<WeekLineChart label="X" formatValue={fmt} points={pts([3, 9])} />);
    fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowLeft" });
    expect(screen.getByRole("status").textContent).toMatch(/^9 /);
  });

  it("sem dados nem meta: rótulo diz e não há linha de meta", () => {
    const { container } = render(<WeekLineChart label="X" formatValue={fmt} points={pts([null, null])} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/^X: sem dados nas últimas 2 semanas\./);
    expect(container.querySelector("[data-meta]")).toBeNull();
    expect(screen.getByText("Sem dados nestas 2 semanas")).toBeTruthy();
  });
});
