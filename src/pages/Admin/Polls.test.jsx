import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
const toast = vi.fn();
vi.mock("../../hooks/useToast", () => ({ useToast: () => toast }));
vi.mock("../../services/polls.service", () => ({
  default: { adminList: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));

import PollsService from "../../services/polls.service";
import Polls from "./Polls";

const existing = {
  _id: "p1",
  key: "uso-de-utm",
  question: "Você já usa UTM?",
  active: true,
  total: 4,
  options: [
    { id: "a", label: "Sim", count: 3, percent: 75 },
    { id: "b", label: "Não", count: 1, percent: 25 },
  ],
};

const renderPage = () =>
  render(
    <MemoryRouter>
      <Polls />
    </MemoryRouter>
  );

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Admin / Enquetes", () => {
  it("lista pergunta, total, contagem e % por opção, e o código para o post", async () => {
    PollsService.adminList.mockResolvedValue({ polls: [existing], minTotalForPercent: 20 });
    renderPage();
    expect(await screen.findByText("Você já usa UTM?")).toBeTruthy();
    expect(screen.getByText("3 · 75%")).toBeTruthy();
    expect(screen.getByText(/4 voto\(s\)/)).toBeTruthy();
    expect(screen.getByText('<div data-poll="uso-de-utm"></div>')).toBeTruthy();
    expect(screen.getByText(/a partir de 20 votos/)).toBeTruthy();
  });

  it("liga e desliga a enquete", async () => {
    PollsService.adminList.mockResolvedValue({ polls: [existing], minTotalForPercent: 20 });
    PollsService.update.mockResolvedValue({ ...existing, active: false });
    renderPage();
    fireEvent.click(await screen.findByRole("checkbox", { name: /Enquete ativa/ }));
    await waitFor(() => expect(PollsService.update).toHaveBeenCalledWith("p1", { active: false }));
    await waitFor(() => expect(screen.getByRole("checkbox", { name: /Enquete ativa/ }).checked).toBe(false));
  });

  it("cria uma enquete e a coloca na lista", async () => {
    PollsService.adminList.mockResolvedValue({ polls: [], minTotalForPercent: 20 });
    PollsService.create.mockResolvedValue({ ...existing, _id: "p2", key: "nova-enquete", question: "Qual canal?" });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /Nova enquete/ }));
    const form = screen.getByRole("form", { name: "Nova enquete" });
    fireEvent.change(within(form).getByLabelText("Chave"), { target: { value: "nova-enquete" } });
    fireEvent.change(within(form).getByLabelText("Pergunta"), { target: { value: "Qual canal?" } });
    fireEvent.change(within(form).getByLabelText("Opção 1"), { target: { value: "Instagram" } });
    fireEvent.change(within(form).getByLabelText("Opção 2"), { target: { value: "LinkedIn" } });
    fireEvent.click(within(form).getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(PollsService.create).toHaveBeenCalledWith({ key: "nova-enquete", question: "Qual canal?", options: ["Instagram", "LinkedIn"] })
    );
    expect(await screen.findByText("Qual canal?")).toBeTruthy();
  });

  it("recusa chave inválida antes de enviar", async () => {
    PollsService.adminList.mockResolvedValue({ polls: [], minTotalForPercent: 20 });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /Nova enquete/ }));
    const form = screen.getByRole("form", { name: "Nova enquete" });
    fireEvent.change(within(form).getByLabelText("Chave"), { target: { value: "x" } });
    fireEvent.click(within(form).getByRole("button", { name: "Salvar" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/Chave/);
    expect(PollsService.create).not.toHaveBeenCalled();
  });

  it("mostra erro de carregamento com botão de tentar de novo", async () => {
    PollsService.adminList.mockRejectedValue(new Error("fora"));
    renderPage();
    expect((await screen.findByRole("alert")).textContent).toMatch(/Não foi possível carregar/);
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
  });

  it("excluir pede confirmação", async () => {
    PollsService.adminList.mockResolvedValue({ polls: [existing], minTotalForPercent: 20 });
    PollsService.remove.mockResolvedValue();
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Excluir uso-de-utm" }));
    expect(PollsService.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(PollsService.remove).toHaveBeenCalledWith("p1"));
    await waitFor(() => expect(screen.queryByText("Você já usa UTM?")).toBeNull());
  });
});
