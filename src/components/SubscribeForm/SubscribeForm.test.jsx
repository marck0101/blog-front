import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/subscriber.service", () => ({
  default: { getCategories: vi.fn(), subscribeWithStatus: vi.fn() },
}));
vi.mock("../../utils/analytics", () => ({ trackEvent: vi.fn() }));

import SubscriberService from "../../services/subscriber.service";
import { trackEvent } from "../../utils/analytics";
import SubscribeForm from "./index";

const cats = [{ slug: "anuncios", label: "Anúncios" }];
const subscribeCalls = () => trackEvent.mock.calls.filter(([name]) => name === "newsletter_subscribe");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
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
