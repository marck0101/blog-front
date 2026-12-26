import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "../../../context/authContext";
import BlogFooter from "./index";
import { TEMAS } from "../../../utils/temas";

vi.mock("../../../utils/analytics", () => ({
  trackEvent: vi.fn(),
  openCookiePreferences: vi.fn(),
  contactMethod: () => null,
}));
vi.mock("../../../utils/features", () => ({ useFeatures: () => ({ suggestions: false }) }));

afterEach(cleanup);
const renderFooter = () => render(
  <AuthContext.Provider value={{ user: null }}>
    <MemoryRouter><BlogFooter /></MemoryRouter>
  </AuthContext.Provider>
);
const hrefs = () => screen.getAllByRole("link").map((a) => a.getAttribute("href"));

describe("Rodapé: páginas que precisam de link interno", () => {
  it("linka /pre-diagnostico", () => {
    renderFooter();
    expect(screen.getByRole("link", { name: "Pré-diagnóstico gratuito do seu site" }).getAttribute("href")).toBe("/pre-diagnostico");
  });

  it("linka todos os temas, inclusive /temas/seguranca-na-diretoria", () => {
    renderFooter();
    expect(hrefs()).toContain("/temas/seguranca-na-diretoria");
    for (const t of TEMAS) expect(hrefs()).toContain(`/temas/${t.slug}`);
  });

  it("links internos sem UTM", () => {
    renderFooter();
    const internos = hrefs().filter((h) => h.startsWith("/"));
    expect(internos.length).toBeGreaterThan(5);
    expect(internos.some((h) => h.includes("utm_"))).toBe(false);
  });
});

describe("Rodapé: texto de apresentação", () => {
  // Mesma linha do topo da home (D6, 26/12/2026): sem prometer resultado.
  it("descreve o blog sem prometer resultado", () => {
    const { container } = renderFooter();
    const texto = container.textContent;
    expect(texto).toContain("sobre tráfego pago, dados e código");
    expect(texto).not.toMatch(/resultados reais/i);
  });
});
