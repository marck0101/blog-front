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
