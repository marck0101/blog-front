import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ADMIN_PAGES, POST_PATH_STEPS } from "../../config/adminPages";

vi.mock("../../components/Header", () => ({ default: () => null }));

import StartHere from "./StartHere";

describe("Comece aqui", () => {
  it("mostra todos os itens do admin com descrição e o caminho de um post", () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <StartHere />
        </MemoryRouter>
      </HelmetProvider>,
    );
    expect(screen.getByRole("heading", { level: 1, name: /comece aqui/i })).toBeTruthy();
    for (const page of Object.values(ADMIN_PAGES)) {
      const link = screen.getByRole("link", { name: page.label });
      expect(link.getAttribute("href")).toBe(page.to);
      expect(screen.getAllByText(page.description).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(
      Object.keys(ADMIN_PAGES).length + POST_PATH_STEPS.length,
    );
    expect(screen.getByText(/A COMPLETAR/)).toBeTruthy();
  });

  it("a rota /admin/comece-aqui existe sob PrivateRoute", () => {
    const src = readFileSync("src/routes/index.jsx", "utf8");
    expect(src).toMatch(/path="\/admin\/comece-aqui"\s+element=\{\s*<PrivateRoute>\s*<StartHere \/>\s*<\/PrivateRoute>/);
  });
});
