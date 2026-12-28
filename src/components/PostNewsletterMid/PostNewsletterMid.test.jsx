import { useRef } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/subscriber.service", () => ({
  default: { getCategories: vi.fn(), subscribeWithStatus: vi.fn() },
}));
vi.mock("../../utils/analytics", () => ({ trackEvent: vi.fn() }));

import SubscriberService from "../../services/subscriber.service";
import { trackEvent } from "../../utils/analytics";
import PostNewsletterMid from "./index";
import { pickMiddleIndex } from "./pickMiddleIndex";
import { CHAVE_ASSINANTE } from "../../utils/newsletterAssinante";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

const paragraphs = (n) => Array.from({ length: n }, (_, i) => `<p>Parágrafo ${i + 1}</p>`).join("");

// Mesmo arranjo do Post: um div com o HTML do post e o componente ao lado
function Harness({ html, enabled = true, categoria = "tecnologia" }) {
  const ref = useRef(null);
  return (
    <>
      <div ref={ref} data-testid="texto" dangerouslySetInnerHTML={{ __html: html }} />
      <PostNewsletterMid contentRef={ref} html={html} enabled={enabled} postSlug="meu-post" postCategory={categoria} box={{ promessa: "1 e-mail por semana." }} />
    </>
  );
}

const mount = (props) => render(<Harness {...props} />);

describe("PostNewsletterMid", () => {
  it("entra no meio do texto, entre os blocos, sem mexer neles", () => {
    SubscriberService.getCategories.mockResolvedValue([]);
    mount({ html: paragraphs(10) });
    const texto = screen.getByTestId("texto");
    const kids = [...texto.children];
    const slot = kids.findIndex((el) => el.hasAttribute("data-newsletter-slot"));
    expect(slot).toBe(5);
    expect(kids).toHaveLength(11);
    expect(kids[slot].getAttribute("data-newsletter-slot")).toBe("meio");
    expect(kids[slot].hasAttribute("data-nosnippet")).toBe(true);
    expect(texto.querySelectorAll(":scope > p")).toHaveLength(10);
    expect(document.getElementById("assinar-meio")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Receba o próximo por e-mail" })).toBeTruthy();
    expect(screen.getByText("1 e-mail por semana.")).toBeTruthy();
  });

  it("não aparece para quem já assina (nem o espaço da caixa)", () => {
    localStorage.setItem(CHAVE_ASSINANTE, "2026-12-22");
    SubscriberService.getCategories.mockResolvedValue([]);
    mount({ html: paragraphs(10) });
    expect(document.querySelector("[data-newsletter-slot]")).toBeNull();
    expect(screen.getByTestId("texto").children).toHaveLength(10);
    expect(document.getElementById("assinar-meio")).toBeNull();
  });

  it("não aparece em post curto nem com o recurso desligado", () => {
    SubscriberService.getCategories.mockResolvedValue([]);
    mount({ html: paragraphs(4) });
    expect(document.querySelector("[data-newsletter-slot]")).toBeNull();
    cleanup();
    mount({ html: paragraphs(12), enabled: false });
    expect(document.querySelector("[data-newsletter-slot]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Assinar" })).toBeNull();
  });

  it("a caixa tem rótulo, não cria h1 e envia pelo mesmo serviço, com post_slug e posicao meio", async () => {
    SubscriberService.getCategories.mockResolvedValue([{ slug: "anuncios", label: "Anúncios" }]);
    SubscriberService.subscribeWithStatus.mockResolvedValue({ data: {}, status: 201 });
    mount({ html: paragraphs(10) });
    expect(document.querySelectorAll("h1")).toHaveLength(0);
    const button = screen.getByRole("button", { name: "Assinar" });
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.change(screen.getByLabelText("Seu email"), { target: { value: "a@b.com" } });
    fireEvent.click(button);
    await screen.findByRole("status");
    expect(SubscriberService.subscribeWithStatus).toHaveBeenCalledTimes(1);
    const payload = SubscriberService.subscribeWithStatus.mock.calls[0][0];
    expect(payload.email).toBe("a@b.com");
    expect(payload.source.location).toBe("post_meio");
    expect(payload.source.post).toBe("meu-post");
    const sub = trackEvent.mock.calls.filter(([n]) => n === "newsletter_subscribe");
    expect(sub).toEqual([["newsletter_subscribe", { post_slug: "meu-post", posicao: "meio" }]]);
  });

  it("o início do preenchimento também leva post_slug e posicao", async () => {
    SubscriberService.getCategories.mockResolvedValue([]);
    mount({ html: paragraphs(10) });
    fireEvent.focus(screen.getByLabelText("Seu email"));
    expect(trackEvent).toHaveBeenCalledWith("newsletter_form_start", {
      form_location: "post_meio",
      post_category: "tecnologia",
      post_slug: "meu-post",
      posicao: "meio",
    });
  });
});

describe("PostNewsletterMid: kit clientes inativos (D4)", () => {
  it("em post de marketing, negócios ou tráfego, oferece o kit no lugar da newsletter", () => {
    for (const categoria of ["marketing", "negocios", "trafego"]) {
      mount({ html: paragraphs(10), categoria });
      const texto = screen.getByTestId("texto");
      const kids = [...texto.children];
      const slot = kids.findIndex((el) => el.hasAttribute("data-newsletter-slot"));
      expect(slot).toBe(5);
      expect(kids[slot].getAttribute("data-newsletter-slot")).toBe("meio-kit");
      expect(texto.querySelectorAll(":scope > p")).toHaveLength(10);
      expect(screen.getByRole("heading", { name: "Kit clientes inativos" })).toBeTruthy();
      const link = screen.getByRole("link", { name: /Ver o kit e baixar/ });
      expect(link.getAttribute("href")).toBe("https://servicos.marck0101.com.br/produtos/planilha-inativos");
      // Link entre sites próprios: sem UTM e sem noreferrer (o catálogo grava a origem)
      expect(link.getAttribute("href")).not.toMatch(/utm_/);
      expect(link.getAttribute("rel")).not.toMatch(/noreferrer/);
      expect(screen.queryByLabelText("Seu email")).toBeNull();
      cleanup();
    }
  });

  it("o clique no kit dispara kit_cta_click com o post", () => {
    mount({ html: paragraphs(10), categoria: "marketing" });
    fireEvent.click(screen.getByRole("link", { name: /Ver o kit e baixar/ }));
    expect(trackEvent).toHaveBeenCalledWith("kit_cta_click", {
      link_location: "post_meio",
      item_id: "kit-clientes-inativos",
      post_slug: "meu-post",
      post_category: "marketing",
    });
  });

  it("quem já assina também vê o kit; em post de tecnologia, não vê nada", () => {
    localStorage.setItem(CHAVE_ASSINANTE, "2026-12-22");
    mount({ html: paragraphs(10), categoria: "trafego" });
    expect(screen.getByTestId("kit-meio")).toBeTruthy();
    cleanup();
    mount({ html: paragraphs(10), categoria: "tecnologia" });
    expect(document.querySelector("[data-newsletter-slot]")).toBeNull();
  });

  it("com o recurso desligado ou em post curto, o kit não aparece", () => {
    mount({ html: paragraphs(12), categoria: "marketing", enabled: false });
    expect(screen.queryByTestId("kit-meio")).toBeNull();
    cleanup();
    mount({ html: paragraphs(4), categoria: "marketing" });
    expect(screen.queryByTestId("kit-meio")).toBeNull();
  });
});

describe("pickMiddleIndex", () => {
  const blocks = (tags) => tags.map((t) => ({ tagName: t }));

  it("usa a metade dos blocos", () => {
    expect(pickMiddleIndex(blocks(Array(10).fill("P")))).toBe(5);
  });

  it("prefere o começo de um h2 perto da metade", () => {
    const tags = Array(10).fill("P");
    tags[6] = "H2";
    expect(pickMiddleIndex(blocks(tags))).toBe(6);
  });

  it("não deixa um título sozinho no fim do trecho de cima", () => {
    const tags = Array(10).fill("P");
    tags[4] = "H3";
    expect(pickMiddleIndex(blocks(tags))).toBe(4);
  });

  it("devolve -1 em texto curto", () => {
    expect(pickMiddleIndex(blocks(Array(5).fill("P")))).toBe(-1);
  });
});
