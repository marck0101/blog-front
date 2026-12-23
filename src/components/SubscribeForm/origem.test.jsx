import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/subscriber.service", () => ({
  default: { getCategories: vi.fn(), subscribeWithStatus: vi.fn() },
}));
vi.mock("../../utils/analytics", () => ({ trackEvent: vi.fn() }));

import SubscriberService from "../../services/subscriber.service";
import { trackEvent } from "../../utils/analytics";
import SubscribeForm from "./index";

// P-20261223-08: toda caixa de inscrição diz de onde veio. Sem o prop, a origem vira
// "home" e a inscrição feita numa página de tema ou season conta como se fosse da home.
const fontes = import.meta.glob("../../**/*.jsx", { query: "?raw", import: "default", eager: true });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

describe("SubscribeForm · origem da inscrição", () => {
  it("todo <SubscribeForm> do site passa location", () => {
    const semOrigem = [];
    for (const [arquivo, codigo] of Object.entries(fontes)) {
      if (/\.test\.jsx$/.test(arquivo)) continue;
      for (const uso of codigo.match(/<SubscribeForm\b[^>]*>/g) || []) {
        if (!/\blocation=/.test(uso)) semOrigem.push(`${arquivo}: ${uso}`);
      }
    }
    expect(semOrigem).toEqual([]);
  });

  it("a origem da página vai no generate_lead e no source da inscrição", async () => {
    SubscriberService.getCategories.mockResolvedValue([{ slug: "anuncios", label: "Anúncios" }]);
    SubscriberService.subscribeWithStatus.mockResolvedValue({ data: {}, status: 201 });
    render(<SubscribeForm compact location="tema" />);
    const botao = screen.getByRole("button", { name: "Assinar" });
    await waitFor(() => expect(botao.disabled).toBe(false));
    fireEvent.change(screen.getByLabelText("Seu email"), { target: { value: "a@b.com" } });
    fireEvent.click(botao);
    await screen.findByText("Inscrição realizada! Obrigado por assinar.");
    expect(SubscriberService.subscribeWithStatus.mock.calls[0][0].source.location).toBe("tema");
    const lead = trackEvent.mock.calls.find(([nome]) => nome === "generate_lead");
    expect(lead[1]).toMatchObject({ lead_source: "newsletter", form_location: "tema" });
  });
});
