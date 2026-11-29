import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ClusterServices, PostServicesBlock } from "./ClusterServices";

afterEach(cleanup);
const trackEvent = vi.fn();
vi.mock("../../utils/analytics", () => ({ trackEvent: (...a) => trackEvent(...a) }));

const wrap = (ui) => render(<MemoryRouter initialEntries={["/temas/x"]}>{ui}</MemoryRouter>);

describe("ClusterServices", () => {
  beforeEach(() => trackEvent.mockClear());

  it("lista os serviços do tema com o nome como texto do link e dispara service_click", () => {
    wrap(<ClusterServices clusterSlug="site-rapido-e-encontravel" />);
    expect(screen.getByRole("heading", { name: "Quer que eu faça isso por você?" })).toBeTruthy();
    const link = screen.getByRole("link", { name: /Site rápido no celular/ });
    expect(link.getAttribute("href")).toBe("https://servicos.marck0101.com.br/servicos/performance");
    expect(screen.getAllByRole("link")).toHaveLength(3);
    fireEvent.click(link);
    expect(trackEvent).toHaveBeenCalledWith("service_click", { item_id: "performance", origin_path: "/temas/x" });
  });

  it("não renderiza nada para tema sem serviços", () => {
    const { container } = wrap(<ClusterServices clusterSlug="seguranca-na-diretoria" />);
    expect(container.innerHTML).toBe("");
  });
});

describe("PostServicesBlock", () => {
  beforeEach(() => trackEvent.mockClear());

  it("tema com serviços: título do bloco e todos os links, sem UTM", () => {
    wrap(<PostServicesBlock clusterSlug="trafego-pago-medido" />);
    expect(screen.getByRole("heading", { name: "Quer isso no seu negócio?" })).toBeTruthy();
    const links = screen.getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "https://servicos.marck0101.com.br/servicos/trafego",
      "https://servicos.marck0101.com.br/servicos/tagueamento",
    ]);
    expect(links.every((a) => !a.getAttribute("href").includes("utm_"))).toBe(true);
    fireEvent.click(links[1]);
    expect(trackEvent).toHaveBeenCalledWith("service_click", { item_id: "tagueamento", origin_path: "/temas/x" });
  });
  it("tema sem serviços: não renderiza", () => {
    expect(wrap(<PostServicesBlock clusterSlug="seguranca-na-diretoria" />).container.innerHTML).toBe("");
  });
  it("post sem tema: não renderiza", () => {
    expect(wrap(<PostServicesBlock clusterSlug={undefined} />).container.innerHTML).toBe("");
  });
});
