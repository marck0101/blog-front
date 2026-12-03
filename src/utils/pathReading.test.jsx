import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { initPaths } from "./pathReading";
import { withHeadingIds } from "./headings";

vi.mock("./analytics", () => ({ trackEvent: vi.fn() }));
import { trackEvent } from "./analytics";

const HTML =
  "<p>Introdução</p>" +
  '<div data-path-choice="p1" data-path-step="1"><p><strong>Qual é a sua hipótese?</strong></p><ul><li><a href="#caminho-a">O criativo cansou</a></li><li><a href="#caminho-b">O público mudou</a></li></ul></div>' +
  '<section id="caminho-a" data-path="p1" data-path-branch="a"><h2>Trecho A</h2><p>texto a</p><p><a href="#final">Ir para o que aprendemos</a></p></section>' +
  '<section id="caminho-b" data-path="p1" data-path-branch="b"><h2>Trecho B</h2><p>texto b</p><p><a href="#final">Ir para o que aprendemos</a></p></section>' +
  '<section id="final" data-path="p1" data-path-end="final"><h2>O que aprendemos</h2><p>fim</p></section>';

const Post = () => <div data-testid="post" dangerouslySetInnerHTML={{ __html: HTML }} />;

let stop;
const start = () => {
  render(<Post />);
  stop = initPaths(screen.getByTestId("post"));
};
const go = (hash) => {
  window.location.hash = hash;
  fireEvent(window, new HashChangeEvent("hashchange"));
};
const visible = (id) => !document.getElementById(id).hidden;
const choiceBlock = () => screen.getByText("Qual é a sua hipótese?").closest("[data-path-choice]");

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, "", "/blog/post");
});
afterEach(() => {
  stop?.();
  cleanup();
});

describe("leitura em caminhos", () => {
  it("sem iniciar (sem JS ou recurso desligado) tudo fica visível, em ordem", () => {
    render(<Post />);
    expect(document.querySelectorAll("[hidden]")).toHaveLength(0);
  });

  it("começa na escolha: caminhos escondidos, escolha e introdução visíveis", () => {
    start();
    expect(visible("caminho-a")).toBe(false);
    expect(visible("caminho-b")).toBe(false);
    expect(visible("final")).toBe(false);
    expect(choiceBlock().hidden).toBe(false);
    expect(screen.getByText("Introdução").closest("[hidden]")).toBeNull();
  });

  it("escolher mostra só o caminho, move o foco e dispara path_choice", () => {
    start();
    fireEvent.click(screen.getByRole("link", { name: "O criativo cansou" }));
    go("#caminho-a");
    expect(visible("caminho-a")).toBe(true);
    expect(visible("caminho-b")).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Trecho A" }));
    expect(trackEvent).toHaveBeenCalledWith("path_choice", { path_id: "p1", choice: "a", step: 1 });
    expect(screen.getByRole("button", { name: "Mostrar todos os caminhos" }).hidden).toBe(false);
  });

  it("chegar ao final dispara path_end uma vez, com o número de passos", () => {
    start();
    fireEvent.click(screen.getByRole("link", { name: "O público mudou" }));
    go("#caminho-b");
    fireEvent.click(screen.getAllByRole("link", { name: "Ir para o que aprendemos", hidden: true })[1]);
    go("#final");
    expect(visible("final")).toBe(true);
    expect(visible("caminho-b")).toBe(false);
    expect(trackEvent).toHaveBeenCalledWith("path_end", { path_id: "p1", ending: "final", steps: 1 });
    go("#caminho-b");
    go("#final");
    expect(trackEvent.mock.calls.filter(([n]) => n === "path_end")).toHaveLength(1);
  });

  it("botão voltar (hash vazio) devolve a escolha", () => {
    start();
    go("#caminho-a");
    expect(choiceBlock().hidden).toBe(true);
    go("");
    expect(visible("caminho-a")).toBe(false);
    expect(choiceBlock().hidden).toBe(false);
  });

  it("endereço com #caminho-b já abre esse caminho, sem roubar o foco", () => {
    window.history.replaceState(null, "", "/blog/post#caminho-b");
    start();
    expect(visible("caminho-b")).toBe(true);
    expect(visible("caminho-a")).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it("âncora de um título dentro de um caminho escondido abre o caminho", () => {
    start();
    document.querySelector("#caminho-b h2").id = "trecho-b";
    go("#trecho-b");
    expect(visible("caminho-b")).toBe(true);
    expect(visible("caminho-a")).toBe(false);
  });

  it("mostrar todos os caminhos mostra tudo e some com o botão", () => {
    start();
    go("#caminho-a");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar todos os caminhos" }));
    expect(document.querySelectorAll("[hidden]")).toHaveLength(1); // só o botão
    go("");
    expect(document.querySelectorAll("section[hidden]")).toHaveLength(0);
    expect(choiceBlock().hidden).toBe(false);
  });

  it("ao parar, tudo volta visível e o botão sai", () => {
    start();
    go("#caminho-a");
    stop();
    expect(document.querySelectorAll("[hidden]")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /todos os caminhos/ })).toBeNull();
  });

  it("post sem bloco de escolha não muda nada", () => {
    render(
      <div data-testid="post">
        <section id="a" data-path="p1">x</section>
      </div>
    );
    stop = initPaths(screen.getByTestId("post"));
    expect(document.getElementById("a").hidden).toBe(false);
  });
});

describe("ids dos títulos e das seções", () => {
  it("título com o mesmo texto de uma seção não repete o id", () => {
    const { headings } = withHeadingIds('<section id="caminho-a"><h2>Caminho A</h2></section>');
    expect(headings[0].id).toBe("caminho-a-2");
  });
});
