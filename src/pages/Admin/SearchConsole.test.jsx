import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
const toast = vi.fn();
vi.mock("../../hooks/useToast", () => ({ useToast: () => toast }));
vi.mock("../../services/searchConsole.service", () => ({
  default: { pendentes: vi.fn(), marcar: vi.fn() },
}));

import SearchConsoleService from "../../services/searchConsole.service";
import SearchConsole from "./SearchConsole";

const post = (n) => ({ _id: `p${n}`, title: `Post ${n}`, slug: `post-${n}`, publishedAt: "2026-12-01T12:00:00.000Z" });

const renderPage = () =>
  render(
    <MemoryRouter>
      <SearchConsole />
    </MemoryRouter>
  );

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Admin / Search Console", () => {
  it("lista os posts pendentes com contagem e link para o post", async () => {
    SearchConsoleService.pendentes.mockResolvedValue({ total: 2, posts: [post(1), post(2)] });
    renderPage();
    expect(await screen.findByText("Post 1")).toBeTruthy();
    expect(screen.getByText("Post 2")).toBeTruthy();
    expect(screen.getByText("2 posts pendentes")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Abrir o post Post 1/ }).getAttribute("href")).toBe("/blog/post-1");
  });

  it("marca como conferido e tira o post da lista", async () => {
    SearchConsoleService.pendentes.mockResolvedValue({ total: 2, posts: [post(1), post(2)] });
    SearchConsoleService.marcar.mockResolvedValue({ _id: "p1", searchConsoleConferidoEm: "2026-12-14T12:00:00.000Z" });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /Marcar como conferido: Post 1/ }));
    await waitFor(() => expect(SearchConsoleService.marcar).toHaveBeenCalledWith("p1", true));
    await waitFor(() => expect(screen.queryByText("Post 1")).toBeNull());
    expect(screen.getByText("Post 2")).toBeTruthy();
    expect(screen.getByText("1 post pendente")).toBeTruthy();
  });

  it("falha ao marcar: avisa e mantém o post na lista", async () => {
    SearchConsoleService.pendentes.mockResolvedValue({ total: 1, posts: [post(1)] });
    SearchConsoleService.marcar.mockRejectedValue(new Error("falhou"));
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /Marcar como conferido: Post 1/ }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.any(String), "error"));
    expect(screen.getByText("Post 1")).toBeTruthy();
  });

  it("lista vazia mostra que está tudo conferido", async () => {
    SearchConsoleService.pendentes.mockResolvedValue({ total: 0, posts: [] });
    renderPage();
    expect(await screen.findByText(/Tudo conferido/)).toBeTruthy();
  });

  it("erro ao carregar mostra alerta e permite tentar de novo", async () => {
    SearchConsoleService.pendentes.mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce({ total: 1, posts: [post(1)] });
    renderPage();
    expect(await screen.findByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Tentar de novo/ }));
    expect(await screen.findByText("Post 1")).toBeTruthy();
  });
});
