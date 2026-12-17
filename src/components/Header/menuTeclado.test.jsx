import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthContext } from "../../context/authContext";
import { ADMIN_PAGES } from "../../config/adminPages";

vi.mock("../../utils/pendingComments", () => ({ usePendingComments: () => 0 }));
vi.mock("../../utils/newSuggestions", () => ({ useNewSuggestions: () => 0 }));
vi.mock("../../services/api", () => ({ default: { get: vi.fn(() => new Promise(() => {})) } }));

import Header from "./index";
import TypedConfirmDialog from "../TypedConfirmDialog";

const html = document.documentElement;
const tecla = (key, extra = {}, el = document.body) => fireEvent.keyDown(el, { key, ...extra });
const botao = () => screen.getByRole("button", { name: "Menu lateral" });

function Pagina({ nome }) {
  return (
    <>
      <Header />
      <main>
        <h1>{nome}</h1>
        <input aria-label="Campo" />
        <div contentEditable suppressContentEditableWarning data-testid="editor" />
      </main>
    </>
  );
}

const abrir = () =>
  render(
    <HelmetProvider>
      <AuthContext.Provider value={{ user: { name: "x" }, logout: vi.fn() }}>
        <MemoryRouter initialEntries={["/admin/posts"]}>
          <Routes>
            <Route path="/admin/posts" element={<Pagina key="a" nome="Tela de posts" />} />
            <Route path="/admin/calendar" element={<Pagina key="b" nome="Tela do calendário" />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </HelmetProvider>,
  );

let desktop;
beforeEach(() => {
  localStorage.clear();
  desktop = true;
  window.matchMedia = vi.fn((q) => ({
    matches: q.includes("min-width") && desktop,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => {
  cleanup();
  delete html.dataset.adminMenu;
});

describe("menu recolhível do painel", () => {
  it("cada tela tem uma letra própria (n e b são do Novo post e do Comece aqui)", () => {
    const teclas = Object.values(ADMIN_PAGES).map((p) => p.tecla).concat("n", "b");
    expect(teclas.every((t) => /^[a-z]$/.test(t))).toBe(true);
    expect(new Set(teclas).size).toBe(teclas.length);
  });

  it("Ctrl+B e o botão alternam, e a escolha vale na próxima página", () => {
    abrir();
    expect(botao().getAttribute("aria-expanded")).toBe("true");
    tecla("b", { ctrlKey: true });
    expect(html.dataset.adminMenu).toBe("recolhido");
    expect(botao().getAttribute("aria-expanded")).toBe("false");
    cleanup();
    abrir();
    expect(html.dataset.adminMenu).toBe("recolhido");
    expect(screen.getByRole("link", { name: "Calendário" })).toBeTruthy();
    fireEvent.click(botao());
    expect(html.dataset.adminMenu).toBeUndefined();
  });

  it("no editor do post, Ctrl+B continua sendo negrito", () => {
    abrir();
    tecla("b", { ctrlKey: true }, screen.getByTestId("editor"));
    expect(html.dataset.adminMenu).toBeUndefined();
  });

  it("abaixo de 1024px, Ctrl+B abre e fecha o menu do topo", () => {
    desktop = false;
    abrir();
    tecla("b", { ctrlKey: true });
    expect(screen.getAllByRole("navigation", { name: "Admin" })).toHaveLength(2);
    tecla("b", { ctrlKey: true });
    expect(screen.getAllByRole("navigation", { name: "Admin" })).toHaveLength(1);
  });
});

describe("atalhos do painel", () => {
  it("G e a letra abrem a tela com o foco no conteúdo, mas não enquanto se digita", () => {
    abrir();
    tecla("g", {}, screen.getByLabelText("Campo"));
    tecla("c", {}, screen.getByLabelText("Campo"));
    expect(screen.getByText("Tela de posts")).toBeTruthy();
    tecla("g");
    tecla("c");
    expect(screen.getByText("Tela do calendário")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });

  it("? abre a lista com foco preso; Esc fecha e devolve o foco", () => {
    abrir();
    botao().focus();
    tecla("?", {}, botao());
    const lista = screen.getByRole("dialog", { name: "Atalhos do teclado" });
    const fechar = within(lista).getByRole("button", { name: "Fechar" });
    const caixa = within(lista).getByRole("checkbox");
    expect(document.activeElement).toBe(fechar);
    tecla("Tab", { shiftKey: true }, fechar);
    expect(document.activeElement).toBe(caixa);
    tecla("Tab", {}, caixa);
    expect(document.activeElement).toBe(fechar);
    tecla("Escape", {}, fechar);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(botao());
  });

  it("os de letra podem ser desligados; Ctrl+B continua", () => {
    abrir();
    tecla("?");
    act(() => screen.getByRole("checkbox").click());
    tecla("Escape", {}, screen.getByRole("button", { name: "Fechar" }));
    tecla("?");
    expect(screen.queryByRole("dialog")).toBeNull();
    tecla("b", { ctrlKey: true });
    expect(html.dataset.adminMenu).toBe("recolhido");
  });
});

it("confirmação digitada: foco no campo e Esc cancela", () => {
  const onCancel = vi.fn();
  render(<TypedConfirmDialog open title="Excluir?" onCancel={onCancel} onConfirm={vi.fn()} />);
  const campo = screen.getByRole("textbox");
  expect(document.activeElement).toBe(campo);
  tecla("Escape", {}, campo);
  expect(onCancel).toHaveBeenCalledOnce();
});
