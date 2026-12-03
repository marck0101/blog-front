import { afterEach, beforeEach, describe, it, expect } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import PageHelp from "./PageHelp";
import { ADMIN_PAGES } from "../../config/adminPages";
import { saveFeatures } from "../../utils/features";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("PageHelp", () => {
  it("modo tutorial desligado (padrão): não renderiza o ?", () => {
    const { container } = render(<PageHelp page="trash" />);
    expect(container.innerHTML).toBe("");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("modo tutorial ligado: mostra o ?", () => {
    act(() => saveFeatures({ adminTutorial: true }));
    render(<PageHelp page="trash" />);
    expect(screen.getByRole("button", { name: /ajuda: lixeira/i })).toBeTruthy();
  });

  it("abre e fecha com 'Para que serve' e 'Quando usar'", () => {
    act(() => saveFeatures({ adminTutorial: true }));
    render(<PageHelp page="trash" />);
    const btn = screen.getByRole("button", { name: /ajuda: lixeira/i });
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(panel.hidden).toBe(true);
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hidden).toBe(false);
    expect(panel.textContent).toContain("Para que serve:");
    expect(panel.textContent).toContain(ADMIN_PAGES.trash.purpose);
    expect(panel.textContent).toContain("Quando usar:");
    expect(panel.textContent).toContain(ADMIN_PAGES.trash.when);
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(panel.hidden).toBe(true);
  });

  it("não renderiza nada para chave desconhecida", () => {
    act(() => saveFeatures({ adminTutorial: true }));
    const { container } = render(<PageHelp page="nao-existe" />);
    expect(container.innerHTML).toBe("");
  });
});
