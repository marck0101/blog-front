import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import PageHelp from "./PageHelp";
import { ADMIN_PAGES } from "../../config/adminPages";

describe("PageHelp", () => {
  it("abre e fecha com 'Para que serve' e 'Quando usar'", () => {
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
    const { container } = render(<PageHelp page="nao-existe" />);
    expect(container.innerHTML).toBe("");
  });
});
