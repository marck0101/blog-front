import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/subscriber.service", () => ({
  default: { getCategories: vi.fn(), subscribeWithStatus: vi.fn() },
}));
vi.mock("../../utils/analytics", () => ({ trackEvent: vi.fn() }));

import SubscriberService from "../../services/subscriber.service";
import { trackEvent } from "../../utils/analytics";
import SubscribeForm from "./index";
import { CHAVE_ASSINANTE } from "../../utils/newsletterAssinante";

const cats = [{ slug: "anuncios", label: "Anúncios" }];
const subscribeCalls = () => trackEvent.mock.calls.filter(([name]) => name === "newsletter_subscribe");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

async function assinar(props) {
  SubscriberService.getCategories.mockResolvedValue(cats);
  render(<SubscribeForm compact location="post_meio" postSlug="meu-post" {...props} />);
  const button = screen.getByRole("button", { name: "Assinar" });
  await waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.change(screen.getByLabelText("Seu email"), { target: { value: "a@b.com" } });
  fireEvent.click(button);
}

describe("SubscribeForm (caixa do meio do post)", () => {
  it("mostra título, promessa e isca configurados", async () => {
    SubscriberService.getCategories.mockResolvedValue(cats);
    render(
      <SubscribeForm compact title="Receba o próximo por e-mail" promessa="1 e-mail por semana." isca="Checklist (PDF)" anchorId="assinar-meio" />
    );
    expect(screen.getByRole("heading", { name: "Receba o próximo por e-mail" })).toBeTruthy();
    expect(screen.getByText("1 e-mail por semana.")).toBeTruthy();
    expect(screen.getByText("Checklist (PDF)")).toBeTruthy();
    expect(document.getElementById("assinar-meio")).toBeTruthy();
  });

  it("dispara newsletter_subscribe com post_slug e posicao só depois do 2xx do backend", async () => {
    SubscriberService.subscribeWithStatus.mockResolvedValue({ data: {}, status: 201 });
    await assinar({ posicao: "meio", isca: "Checklist (PDF)", iscaUrl: "https://exemplo.com/c.pdf" });
    await screen.findByRole("status");
    expect(subscribeCalls()).toEqual([["newsletter_subscribe", { post_slug: "meu-post", posicao: "meio" }]]);
    expect(screen.getByRole("link", { name: /Checklist \(PDF\)/ }).getAttribute("href")).toBe("https://exemplo.com/c.pdf");
  });

  it("não dispara quando o backend recusa (409 ou erro)", async () => {
    SubscriberService.subscribeWithStatus.mockRejectedValue(Object.assign(new Error("x"), { response: { status: 409 } }));
    await assinar({ posicao: "meio" });
    await screen.findByText("Você já está inscrito com este email.");
    expect(subscribeCalls()).toEqual([]);
  });

  it("não dispara antes da resposta (clique sozinho não conta)", async () => {
    SubscriberService.subscribeWithStatus.mockReturnValue(new Promise(() => {}));
    await assinar({ posicao: "fim" });
    expect(SubscriberService.subscribeWithStatus).toHaveBeenCalled();
    expect(subscribeCalls()).toEqual([]);
  });
});

describe("SubscribeForm (quem já assina)", () => {
  it("marca o navegador depois da inscrição confirmada, sem guardar o e-mail", async () => {
    SubscriberService.subscribeWithStatus.mockResolvedValue({ data: {}, status: 201 });
    await assinar({ posicao: "fim" });
    await screen.findByRole("status");
    const marca = localStorage.getItem(CHAVE_ASSINANTE);
    expect(marca).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(JSON.stringify(localStorage)).not.toContain("a@b.com");
  });

  it("marca também quando o e-mail já estava cadastrado (409)", async () => {
    SubscriberService.subscribeWithStatus.mockRejectedValue(Object.assign(new Error("x"), { response: { status: 409 } }));
    await assinar({ posicao: "meio" });
    await screen.findByText("Você já está inscrito com este email.");
    expect(localStorage.getItem(CHAVE_ASSINANTE)).toBeTruthy();
  });

  it("não marca quando dá erro", async () => {
    SubscriberService.subscribeWithStatus.mockRejectedValue(Object.assign(new Error("x"), { response: { status: 500 } }));
    await assinar({ posicao: "fim" });
    await screen.findByText("Não deu para concluir a inscrição agora. Tente de novo em instantes.");
    expect(localStorage.getItem(CHAVE_ASSINANTE)).toBeNull();
  });

  it("quem já assina vê só uma linha com a âncora, sem formulário e sem buscar temas", () => {
    localStorage.setItem(CHAVE_ASSINANTE, "2026-12-22");
    render(<SubscribeForm compact location="post" postSlug="meu-post" posicao="fim" />);
    expect(screen.getByTestId("newsletter-ja-assina")).toBeTruthy();
    expect(document.getElementById("assinar")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Assinar" })).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(SubscriberService.getCategories).not.toHaveBeenCalled();
  });
});

describe("SubscribeForm (mensagens de erro)", () => {
  it("e-mail sem formato não chega ao backend e diz o que conferir", async () => {
    SubscriberService.getCategories.mockResolvedValue(cats);
    render(<SubscribeForm compact location="post_topo" postSlug="meu-post" posicao="topo" />);
    const button = screen.getByRole("button", { name: "Assinar" });
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.change(screen.getByLabelText("Seu email"), { target: { value: "nome@gmail" } });
    fireEvent.click(button);
    expect((await screen.findByRole("alert")).textContent).toMatch(/Confira o e-mail/);
    expect(SubscriberService.subscribeWithStatus).not.toHaveBeenCalled();
  });

  it("422 do backend vira o aviso de conferir o e-mail", async () => {
    SubscriberService.subscribeWithStatus.mockRejectedValue(Object.assign(new Error("x"), { response: { status: 422 } }));
    await assinar({ posicao: "topo" });
    expect((await screen.findByRole("alert")).textContent).toMatch(/Confira o e-mail/);
    expect(localStorage.getItem(CHAVE_ASSINANTE)).toBeNull();
  });

  it("429 do backend pede para esperar alguns minutos", async () => {
    SubscriberService.subscribeWithStatus.mockRejectedValue(Object.assign(new Error("x"), { response: { status: 429 } }));
    await assinar({ posicao: "topo" });
    expect((await screen.findByRole("alert")).textContent).toMatch(/alguns minutos/);
  });
});
