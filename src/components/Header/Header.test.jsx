import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthContext } from "../../context/authContext";
import { ADMIN_GROUPS_CONFIG, ADMIN_PAGES, START_HERE } from "../../config/adminPages";

vi.mock("../../utils/pendingComments", () => ({ usePendingComments: () => 0 }));
vi.mock("../../utils/newSuggestions", () => ({ useNewSuggestions: () => 0 }));

import Header from "./index";

function renderHeader(path = "/admin/posts") {
  return render(
    <HelmetProvider>
      <AuthContext.Provider value={{ user: { name: "x" }, logout: vi.fn() }}>
        <MemoryRouter initialEntries={[path]}>
          <Header />
        </MemoryRouter>
      </AuthContext.Provider>
    </HelmetProvider>,
  );
}

describe("menu do admin", () => {
  it("tem 4 grupos, com os itens e as descrições vindos da config", () => {
    renderHeader();
    const nav = screen.getAllByRole("navigation", { name: "Admin" })[0];
    expect(ADMIN_GROUPS_CONFIG.map((g) => g.label)).toEqual(["Conteúdo", "Audiência", "Resultados", "Operação"]);
    for (const group of ADMIN_GROUPS_CONFIG) {
      const region = within(nav).getByRole("group", { name: group.label });
      const links = within(region).getAllByRole("link");
      expect(links).toHaveLength(group.keys.length);
      group.keys.forEach((key, i) => {
        const page = ADMIN_PAGES[key];
        expect(links[i].getAttribute("href")).toBe(page.to);
        expect(links[i].getAttribute("title")).toBe(page.description);
        expect(within(links[i]).getByText(page.label)).toBeTruthy();
        expect(within(links[i]).getByText(page.description)).toBeTruthy();
      });
    }
  });

  it("mostra Comece aqui no topo e mantém as rotas", () => {
    renderHeader();
    const nav = screen.getAllByRole("navigation", { name: "Admin" })[0];
    const first = within(nav).getAllByRole("link")[0];
    expect(first.getAttribute("href")).toBe("/admin/comece-aqui");
    expect(first.textContent).toContain(START_HERE.label);
    expect(ADMIN_PAGES.dashboard.to).toBe("/admin");
    expect(ADMIN_PAGES.features.to).toBe("/admin/recursos");
  });

  it("descrições com até 60 caracteres", () => {
    for (const page of Object.values(ADMIN_PAGES)) expect(page.description.length).toBeLessThanOrEqual(60);
  });
});
