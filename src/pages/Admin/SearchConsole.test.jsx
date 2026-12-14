import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
const toast = vi.fn();
vi.mock("../../hooks/useToast", () => ({ useToast: () => toast }));
vi.mock("../../services/searchConsole.service", () => ({
  default: { status: vi.fn(), marcar: vi.fn(), conferirAgora: vi.fn() },
}));

import SearchConsoleService from "../../services/searchConsole.service";
import SearchConsole from "./SearchConsole";

const post = (n, extra = {}) => ({ _id: `p${n}`, title: `Post ${n}`, slug: `post-${n}`, publishedAt: "2026-12-01T12:00:00.000Z", ...extra });
const payload = (over = {}) => ({
  total: 2,
  posts: [post(1), post(2)],
  naoIndexados7Dias: [],
  execucao: { configurado: true, limitePorLote: 200, ultimaExecucaoEm: null, ultimoResumo: null, cotaEsgotadaEm: null },
  ...over,
});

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
  it("mostra os estados, datas e origem do conferido por post", async () => {
    SearchConsoleService.status.mockResolvedValue(
      payload({
        posts: [
          post(1, { searchConsoleConferidoEm: "2026-12-10T10:00:00Z", searchConsole: { estado: "indexado", conferidoOrigem: "auto", ultimaChecagemEm: "2026-12-10T10:00:00Z", lastCrawlTime: "2026-12-09T10:00:00Z" } }),
          post(2, { searchConsole: { estado: "detectado", coverageState: "Discovered - currently not indexed" } }),
          post(3, { searchConsole: { estado: "rastreado" } }),
          post(4, { searchConsole: { erro: { mensagem: "HTTP 403" } } }),
        ],
      })
    );
    renderPage();
    expect(await screen.findByText("Indexado")).toBeTruthy();
    expect(screen.getByText("Detectado, não indexado")).toBeTruthy();
    expect(screen.getByText("Rastreado, não indexado")).toBeTruthy();
    expect(screen.getByText("Erro")).toBeTruthy();
    expect(screen.getByText(/Automático/)).toBeTruthy();
    expect(screen.getByText(/HTTP 403/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Abrir o post Post 1/ }).getAttribute("href")).toBe("/blog/post-1");
  });

  it("lista não indexados há mais de 7 dias com sugestões de link", async () => {
    SearchConsoleService.status.mockResolvedValue(
      payload({ naoIndexados7Dias: [{ _id: "p2", title: "Post 2", slug: "post-2", primeiraVezNaoIndexadoEm: "2026-12-01T00:00:00Z", estado: "detectado", sugestoes: [{ origem: { title: "Vizinho", slug: "vizinho" }, ancora: "Post 2" }] }] })
    );
    renderPage();
    expect(await screen.findByText(/Não indexados há mais de 7 dias \(1\)/)).toBeTruthy();
    expect(screen.getByText("Vizinho")).toBeTruthy();
  });

  it("marcar como conferido manualmente chama a API e recarrega", async () => {
    SearchConsoleService.status.mockResolvedValue(payload());
    SearchConsoleService.marcar.mockResolvedValue({ _id: "p1" });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /Marcar como conferido: Post 1/ }));
    await waitFor(() => expect(SearchConsoleService.marcar).toHaveBeenCalledWith("p1", true));
    await waitFor(() => expect(SearchConsoleService.status).toHaveBeenCalledTimes(2));
  });

  it("falha ao marcar: avisa", async () => {
    SearchConsoleService.status.mockResolvedValue(payload());
    SearchConsoleService.marcar.mockRejectedValue(new Error("falhou"));
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /Marcar como conferido: Post 1/ }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.any(String), "error"));
  });

  it("Conferir agora roda o lote e avisa; cota esgotada vira aviso de erro", async () => {
    SearchConsoleService.status.mockResolvedValue(payload());
    SearchConsoleService.conferirAgora.mockResolvedValueOnce({ checked: 5, indexed: 3, restantes: 10, cotaEsgotada: false });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /Conferir agora/ }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.stringContaining("5 URL(s)")));
    SearchConsoleService.conferirAgora.mockResolvedValueOnce({ checked: 1, indexed: 0, restantes: 9, cotaEsgotada: true });
    fireEvent.click(screen.getByRole("button", { name: /Conferir agora/ }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.stringContaining("Cota"), "error"));
  });

  it("sem credencial: avisa e desabilita o botão; cota recente mostra aviso", async () => {
    SearchConsoleService.status.mockResolvedValue(payload({ execucao: { configurado: false, cotaEsgotadaEm: new Date().toISOString() } }));
    renderPage();
    expect(await screen.findByText(/ainda não está configurada/)).toBeTruthy();
    expect(screen.getByText(/cota da API/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Conferir agora/ }).disabled).toBe(true);
  });

  it("sem posts publicados", async () => {
    SearchConsoleService.status.mockResolvedValue(payload({ total: 0, posts: [] }));
    renderPage();
    expect(await screen.findByText(/Nenhum post publicado/)).toBeTruthy();
  });

  it("erro ao carregar mostra alerta e permite tentar de novo", async () => {
    SearchConsoleService.status.mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce(payload());
    renderPage();
    expect(await screen.findByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Tentar de novo/ }));
    expect(await screen.findByText("Post 1")).toBeTruthy();
  });
});
