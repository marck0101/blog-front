import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthContext } from "../../context/authContext";
import { ADMIN_GROUPS_CONFIG, ADMIN_MENU_CLASSICO, ADMIN_PAGES, START_HERE } from "../../config/adminPages";
import { saveFeatures } from "../../utils/features";

vi.mock("../../utils/pendingComments", () => ({ usePendingComments: () => 0 }));
vi.mock("../../utils/newSuggestions", () => ({ useNewSuggestions: () => 0 }));
vi.mock("../../services/api", () => ({ default: { get: vi.fn(() => new Promise(() => {})) } }));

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

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("menu do admin com o modo tutorial desligado (padrão)", () => {
  it("mostra o menu clássico: 3 grupos, nomes antigos, sem descrição nem Comece aqui", () => {
    renderHeader();
    const nav = screen.getAllByRole("navigation", { name: "Admin" })[0];
    expect(within(nav).queryByRole("group")).toBeNull();
    expect(ADMIN_MENU_CLASSICO.map((g) => g.label)).toEqual(["Conteúdo", "Audiência", "Conta"]);
    const links = within(nav).getAllByRole("link").filter((l) => l.getAttribute("href").startsWith("/admin"));
    const expected = ADMIN_MENU_CLASSICO.flatMap((g) => g.links);
    expect(links.map((l) => l.getAttribute("href"))).toEqual(expected.map((l) => l.to).concat("/admin/create-post"));
    expected.forEach((item, i) => {
      expect(links[i].textContent).toBe(item.label);
      expect(links[i].getAttribute("title")).toBeNull();
    });
    for (const old of ["Cockpit", "Dashboard", "Seasons", "Mapa", "Vitrine", "Recursos", "Públicos", "Envios", "Conta"]) {
      expect(within(nav).getAllByText(old).length).toBeGreaterThan(0);
    }
    expect(within(nav).queryByText(START_HERE.label)).toBeNull();
    expect(nav.querySelector('a[href="/admin/comece-aqui"]')).toBeNull();
    expect(within(nav).queryByText(ADMIN_PAGES.posts.description)).toBeNull();
  });

  it("mantém as mesmas rotas do menu novo", () => {
    const classic = ADMIN_MENU_CLASSICO.flatMap((g) => g.links.map((l) => l.to)).sort();
    const novo = Object.values(ADMIN_PAGES).map((p) => p.to).sort();
    expect(classic).toEqual(novo);
  });
});

describe("menu do admin com o modo tutorial ligado", () => {
  beforeEach(() => act(() => saveFeatures({ adminTutorial: true })));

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
