import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { saveFeatures } from "../../../utils/features";
import { toggleFavorite } from "../../../utils/favorites";

vi.mock("../../../utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../../../services/subscriber.service", () => ({ default: { getCategories: vi.fn(async () => []) } }));
vi.mock("../../../services/seasons.service", () => ({ default: { getPublic: vi.fn(async () => []) } }));
vi.mock("../../ThemeToggle", () => ({ default: () => null }));
vi.mock("../../SkinToggle", () => ({ default: () => null }));

import BlogHeader from "./index";
import SuggestTopicCard from "../../SuggestTopicCard";

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <BlogHeader />
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Minhas leituras no cabeçalho", () => {
  it("abre Minhas leituras e, clicando de novo lá dentro, volta para todas as publicações", () => {
    toggleFavorite({ slug: "a", title: "A" });
    renderAt("/blog");
    const open = screen.getByTitle("Minhas leituras");
    expect(open.getAttribute("href")).toBe("/favoritos");
    expect(open.getAttribute("aria-pressed")).toBe("false");
    cleanup();

    renderAt("/favoritos");
    const close = screen.getByTitle("Ver todas as publicações");
    expect(close.getAttribute("href")).toBe("/blog");
    expect(close.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("Sugira um tema", () => {
  it("aparece como etiqueta no cabeçalho, guardando a página de origem", () => {
    renderAt("/blog/um-post");
    const chips = screen.getAllByRole("link", { name: /Sugira um tema/ });
    expect(chips[0].getAttribute("href")).toBe("/sugestoes?de=%2Fblog%2Fum-post");
  });

  it("some quando o recurso está desligado no painel", () => {
    saveFeatures({ suggestions: false });
    render(
      <MemoryRouter initialEntries={["/blog"]}>
        <SuggestTopicCard />
      </MemoryRouter>
    );
    expect(screen.queryByRole("link", { name: /Sugira um tema/ })).toBeNull();
  });
});

describe("Serviços", () => {
  it("o menu aponta para o catálogo, sem UTM", () => {
    renderAt("/blog");
    const link = screen.getByTestId("servicos-link");
    expect(link.getAttribute("href")).toBe("https://servicos.marck0101.com.br");
  });
  it("fica fora do <nav> com rolagem horizontal, que o cortava", () => {
    renderAt("/blog");
    const link = screen.getByTestId("servicos-link");
    expect(link.closest("nav")).toBeNull();
    // mora no dropdown "Mais", que fica fora da faixa que rola e nunca some
    expect(link.parentElement.parentElement.querySelector("button[aria-haspopup]").textContent).toContain("Mais");
  });
});

describe("Menu do celular", () => {
  it("o botão informa se o menu está aberto e aponta para ele", () => {
    const { container } = renderAt("/blog");
    const botao = screen.getByRole("button", { name: "Abrir menu" });
    expect(botao.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(botao);
    const fechar = screen.getByRole("button", { name: "Fechar menu" });
    expect(fechar.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector(`#${fechar.getAttribute("aria-controls")}`)).not.toBeNull();
  });
});
