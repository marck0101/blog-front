import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  FEATURE_DEFAULTS,
  NEWSLETTER_BOX_DEFAULT,
  getFeatures,
  getNewsletterBox,
  isFeatureOn,
  saveFeatures,
  saveNewsletterBox,
} from "./features";
import { getSkin, setSkin } from "./skin";
import SkinToggle from "../components/SkinToggle";
import TerminalOffer from "../components/TerminalOffer";

vi.mock("../services/settings.service", () => ({
  default: {
    getFeatures: vi.fn(async () => ({
      features: { skins: true, terminalOffer: true, toc: true, readingProgress: true, adminTutorial: false, newsletterMidPost: false },
      newsletterBox: { promessa: "1 e-mail por semana com o que funcionou em anúncios e medição para negócios locais. Sem spam.", isca: "", iscaUrl: "" },
      updatedAt: null,
    })),
    setNewsletterBox: vi.fn(async (box) => ({ newsletterBox: box })),
    setFeature: vi.fn(async (name, on) => ({
      features: { skins: true, terminalOffer: true, toc: true, readingProgress: true, adminTutorial: false, [name]: on },
      updatedAt: "2026-11-13T18:00:00Z",
    })),
  },
}));
vi.mock("../services/newsletter.service", () => ({
  default: {
    getSettings: vi.fn(async () => ({ mode: "post", digestSubject: "O que saiu no blog esta semana | marck0101", digestWeekday: 5, digestLinks: 3 })),
    saveSettings: vi.fn(),
  },
}));
vi.mock("../hooks/useToast", () => ({ useToast: () => vi.fn() }));
vi.mock("../components/Header", () => ({ default: () => null }));

import SettingsService from "../services/settings.service";
import Features from "../pages/Admin/Features";

const root = document.documentElement;

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("cookiesAccepted", "essential");
  root.className = "";
  window.history.replaceState(null, "", "/blog/um-post");
});
afterEach(cleanup);

describe("recursos do blog (leitor)", () => {
  it("sem resposta da API, tudo ligado", () => {
    expect(getFeatures()).toEqual(FEATURE_DEFAULTS);
  });

  it("modo tutorial do painel nasce desligado e só liga com true explícito", () => {
    expect(FEATURE_DEFAULTS.adminTutorial).toBe(false);
    expect(getFeatures().adminTutorial).toBe(false);
    expect(isFeatureOn("adminTutorial")).toBe(false);
    act(() => saveFeatures({ adminTutorial: "sim" }));
    expect(getFeatures().adminTutorial).toBe(false);
    act(() => saveFeatures({ adminTutorial: true }));
    expect(getFeatures().adminTutorial).toBe(true);
  });

  it("guarda só os nomes conhecidos, só true/false", () => {
    act(() => saveFeatures({ toc: false, skins: "nao", hack: true }));
    expect(getFeatures()).toEqual({ ...FEATURE_DEFAULTS, toc: false });
    expect(isFeatureOn("toc")).toBe(false);
  });

  it("valor estragado no navegador volta ao padrão", () => {
    localStorage.setItem("site-features", "{oops");
    expect(getFeatures()).toEqual(FEATURE_DEFAULTS);
  });

  it("desligar os estilos tira o Terminal da página aberta e religar devolve", () => {
    setSkin("terminal");
    expect(root.classList.contains("terminal")).toBe(true);

    act(() => saveFeatures({ skins: false }));
    expect(getSkin()).toBe("atual");
    expect(root.classList.contains("raiz")).toBe(false);
    expect(localStorage.getItem("skin")).toBe("terminal"); // escolha do leitor fica

    act(() => saveFeatures({ skins: true }));
    expect(root.classList.contains("terminal")).toBe(true);
  });

  it("seletor de estilo some com os estilos desligados", () => {
    const { container } = render(<SkinToggle />);
    expect(screen.getByTitle("Estilo do blog")).toBeTruthy();
    act(() => saveFeatures({ skins: false }));
    expect(container.innerHTML).toBe("");
  });

  it("convite do Terminal some se ele ou os estilos estiverem desligados", () => {
    const { container } = render(<TerminalOffer category="tecnologia" />);
    expect(screen.getByRole("complementary", { name: "Convite para o modo terminal" })).toBeTruthy();
    act(() => saveFeatures({ terminalOffer: false }));
    expect(container.innerHTML).toBe("");
    act(() => saveFeatures({ skins: false }));
    expect(container.innerHTML).toBe("");
  });
});

describe("página Recursos do blog (painel)", () => {
  beforeEach(() => {
    SettingsService.setFeature.mockClear();
    SettingsService.setNewsletterBox.mockClear();
    act(() => saveNewsletterBox(NEWSLETTER_BOX_DEFAULT));
  });

  const openDialog = async (name) => {
    render(<MemoryRouter><Features /></MemoryRouter>);
    const sw = await screen.findByRole("switch", { name });
    fireEvent.click(sw);
    return { sw, dialog: screen.getByRole("alertdialog") };
  };

  it("o clique pergunta antes e nada muda até confirmar", async () => {
    const { sw, dialog } = await openDialog("Sumário do post");
    expect(dialog.textContent).toContain("Tem certeza que quer desligar sumário do post?");
    expect(document.activeElement.textContent).toBe("Cancelar");
    expect(SettingsService.setFeature).not.toHaveBeenCalled();
    expect(sw.getAttribute("aria-checked")).toBe("true");
  });

  it("Sim: desliga", async () => {
    const { sw } = await openDialog("Sumário do post");
    fireEvent.click(screen.getByRole("button", { name: "Sim, desligar" }));
    expect(SettingsService.setFeature).toHaveBeenCalledWith("toc", false);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(sw.getAttribute("aria-checked")).toBe("false");
  });

  it("erro ao salvar: mostra o motivo, continua aberto e nada muda", async () => {
    SettingsService.setFeature.mockRejectedValueOnce(new Error("rede"));
    const { sw } = await openDialog("Barra de leitura");
    fireEvent.click(screen.getByRole("button", { name: "Sim, desligar" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(sw.getAttribute("aria-checked")).toBe("true");
  });

  it("mostra o Modo tutorial do painel, desligado, e liga na hora ao confirmar", async () => {
    render(<MemoryRouter><Features /></MemoryRouter>);
    expect(await screen.findByText("Modo tutorial do painel")).toBeTruthy();
    const sw = await screen.findByRole("switch", { name: "Modo tutorial do painel" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(sw);
    expect(screen.getByRole("alertdialog").textContent).toContain("Menu em grupos com descrição, botão ? em cada página e a página Comece aqui.");
    fireEvent.click(screen.getByRole("button", { name: "Sim, ligar" }));
    expect(SettingsService.setFeature).toHaveBeenCalledWith("adminTutorial", true);
    await waitFor(() => expect(sw.getAttribute("aria-checked")).toBe("true"));
    expect(getFeatures().adminTutorial).toBe(true);
  });

  it("Cancelar fecha sem salvar", async () => {
    await openDialog("Estilos de época");
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(SettingsService.setFeature).not.toHaveBeenCalled();
  });

  it("inscrição no meio do post nasce desligada e liga pelo painel", async () => {
    expect(FEATURE_DEFAULTS.newsletterMidPost).toBe(false);
    render(<MemoryRouter><Features /></MemoryRouter>);
    const sw = await screen.findByRole("switch", { name: "Inscrição no meio do post" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(sw);
    fireEvent.click(screen.getByRole("button", { name: "Sim, ligar" }));
    expect(SettingsService.setFeature).toHaveBeenCalledWith("newsletterMidPost", true);
  });

  it("editor do texto da caixa salva promessa, isca e link e atualiza o navegador", async () => {
    render(<MemoryRouter><Features /></MemoryRouter>);
    const promessa = await screen.findByLabelText("Promessa");
    expect(promessa.value).toBe(NEWSLETTER_BOX_DEFAULT.promessa);
    fireEvent.change(promessa, { target: { value: "Toda sexta, 3 links que funcionaram." } });
    fireEvent.change(screen.getByLabelText("Isca (opcional)"), { target: { value: "Checklist (PDF)" } });
    fireEvent.change(screen.getByLabelText("Link da isca"), { target: { value: "https://exemplo.com/c.pdf" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar texto" }));
    await waitFor(() =>
      expect(SettingsService.setNewsletterBox).toHaveBeenCalledWith({
        promessa: "Toda sexta, 3 links que funcionaram.",
        isca: "Checklist (PDF)",
        iscaUrl: "https://exemplo.com/c.pdf",
      })
    );
    await waitFor(() => expect(getNewsletterBox().isca).toBe("Checklist (PDF)"));
  });

  it("editor mostra o erro do backend e não muda o navegador", async () => {
    SettingsService.setNewsletterBox.mockRejectedValueOnce(new Error("rede"));
    render(<MemoryRouter><Features /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("button", { name: "Salvar texto" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(getNewsletterBox()).toEqual(NEWSLETTER_BOX_DEFAULT);
  });
});

describe("texto da caixa de inscrição (navegador)", () => {
  it("aceita só link https e campos conhecidos", () => {
    act(() => saveNewsletterBox({ promessa: "Uma promessa boa.", isca: "PDF", iscaUrl: "javascript:alert(1)", hack: 1 }));
    expect(getNewsletterBox()).toEqual({ promessa: "Uma promessa boa.", isca: "PDF", iscaUrl: "" });
    expect(JSON.parse(localStorage.getItem("site-newsletter-box"))).toEqual(getNewsletterBox());
  });

  it("sem promessa não troca o texto", () => {
    const antes = getNewsletterBox();
    act(() => saveNewsletterBox({ promessa: "  ", isca: "PDF" }));
    act(() => saveNewsletterBox(null));
    expect(getNewsletterBox()).toBe(antes);
  });
});
