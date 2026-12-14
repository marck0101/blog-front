import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const toast = vi.fn();
vi.mock("../../hooks/useToast", () => ({ useToast: () => toast }));
vi.mock("../../services/newsletter.service", () => ({
  default: { getSettings: vi.fn(), saveSettings: vi.fn() },
}));

import NewsletterService from "../../services/newsletter.service";
import NewsletterModeEditor from "./NewsletterModeEditor";
import { changedFields } from "../../utils/newsletterSettings";

const SAVED = { mode: "post", digestSubject: "O que saiu no blog esta semana | marck0101", digestWeekday: 5, digestLinks: 3 };

beforeEach(() => {
  toast.mockClear();
  NewsletterService.getSettings.mockResolvedValue({ ...SAVED });
  NewsletterService.saveSettings.mockImplementation(async (changes) => ({ ...SAVED, ...changes }));
});
afterEach(cleanup);

describe("changedFields", () => {
  it("devolve só o que mudou e compara o assunto sem espaços nas pontas", () => {
    expect(changedFields(SAVED, { ...SAVED })).toEqual({});
    expect(changedFields(SAVED, { ...SAVED, digestSubject: `  ${SAVED.digestSubject} ` })).toEqual({});
    expect(changedFields(SAVED, { ...SAVED, mode: "semanal", digestLinks: 2 })).toEqual({ mode: "semanal", digestLinks: 2 });
  });
});

describe("Como a newsletter sai (painel)", () => {
  it("mostra o modo salvo; campos do resumo ficam travados no modo post; salvar começa desligado", async () => {
    render(<NewsletterModeEditor />);
    expect((await screen.findByRole("radio", { name: /um aviso a cada post/i })).checked).toBe(true);
    expect(screen.getByLabelText(/dia do resumo/i).matches(":disabled")).toBe(true);
    expect(screen.getByLabelText(/dia do resumo/i).value).toBe("5");
    expect(screen.getByRole("button", { name: "Salvar" }).disabled).toBe(true);
  });

  it("passar para o semanal avisa o efeito e envia só o modo", async () => {
    render(<NewsletterModeEditor />);
    fireEvent.click(await screen.findByRole("radio", { name: /resumo semanal/i }));
    expect(screen.getByRole("status").textContent).toMatch(/posts publicados não geram aviso.*próxima sexta/i);
    expect(screen.getByLabelText(/dia do resumo/i).matches(":disabled")).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: /passar para o resumo semanal/i }));
    await waitFor(() => expect(NewsletterService.saveSettings).toHaveBeenCalledWith({ mode: "semanal" }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("Newsletter no modo semanal: resumo toda sexta"));
    expect(screen.getByRole("button", { name: "Salvar" }).disabled).toBe(true);
  });

  it("no semanal, muda dia, links e assunto (números como número)", async () => {
    NewsletterService.getSettings.mockResolvedValue({ ...SAVED, mode: "semanal" });
    render(<NewsletterModeEditor />);
    fireEvent.change(await screen.findByLabelText(/dia do resumo/i), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText(/links no resumo/i), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText(/assunto do resumo/i), { target: { value: "Da semana: {titulo}" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(NewsletterService.saveSettings).toHaveBeenCalledWith({ digestWeekday: 4, digestLinks: 2, digestSubject: "Da semana: {titulo}" })
    );
    expect(toast).toHaveBeenCalledWith("Configuração da newsletter salva");
  });

  it("mostra o erro da API e não muda o salvo", async () => {
    NewsletterService.saveSettings.mockRejectedValue({ response: { status: 422, data: { message: "Assunto muito curto" } } });
    NewsletterService.getSettings.mockResolvedValue({ ...SAVED, mode: "semanal" });
    render(<NewsletterModeEditor />);
    fireEvent.change(await screen.findByLabelText(/assunto do resumo/i), { target: { value: "Oi" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(toast).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Salvar" }).disabled).toBe(false);
  });

  it("avisa quando não consegue carregar", async () => {
    NewsletterService.getSettings.mockRejectedValue(new Error("falhou"));
    render(<NewsletterModeEditor />);
    expect(await screen.findByText(/não foi possível carregar a configuração/i)).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
  });
});
