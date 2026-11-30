import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/polls.service", () => ({ default: { get: vi.fn(), vote: vi.fn() } }));
vi.mock("../../utils/analytics", () => ({ trackEvent: vi.fn() }));

import PollsService from "../../services/polls.service";
import { trackEvent } from "../../utils/analytics";
import Poll, { NOT_ENOUGH } from "./index";
import PostPolls from "./PostPolls";

const options = [
  { id: "a", label: "Sim" },
  { id: "b", label: "Às vezes" },
  { id: "c", label: "Não" },
];
const poll = (over = {}) => ({ key: "uso-de-utm", question: "Você já usa UTM?", options, total: 3, percentages: null, ...over });
const httpError = (status, error) => Object.assign(new Error("x"), { response: { status, data: { error } } });

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Poll", () => {
  it("mostra a pergunta num grupo, as opções como botões e o aviso de anonimato", async () => {
    PollsService.get.mockResolvedValue(poll());
    render(<Poll pollKey="uso-de-utm" />);
    expect(await screen.findByRole("group", { name: "Você já usa UTM?" })).toBeTruthy();
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["Sim", "Às vezes", "Não"]);
    expect(screen.getByText("Voto anônimo: guardamos só quantas pessoas escolheram cada opção.")).toBeTruthy();
  });

  it("votar: envia a opção, guarda no navegador, dispara o evento e mostra a mensagem de poucos votos", async () => {
    PollsService.get.mockResolvedValue(poll());
    PollsService.vote.mockResolvedValue(poll({ total: 4, voted: "b" }));
    render(<Poll pollKey="uso-de-utm" />);
    fireEvent.click(await screen.findByRole("button", { name: "Às vezes" }));

    await waitFor(() => expect(screen.getByText(NOT_ENOUGH)).toBeTruthy());
    expect(PollsService.vote).toHaveBeenCalledWith("uso-de-utm", "b");
    expect(localStorage.getItem("poll:uso-de-utm")).toBe("b");
    expect(trackEvent).toHaveBeenCalledWith("poll_vote", { poll_id: "uso-de-utm", opcao: "Às vezes" });
    expect(screen.queryByRole("button", { name: "Sim" })).toBeNull();
  });

  it("com 20 votos ou mais mostra a porcentagem da opção escolhida", async () => {
    PollsService.get.mockResolvedValue(poll({ total: 25, percentages: { a: 60, b: 30, c: 10 } }));
    PollsService.vote.mockResolvedValue(poll({ total: 26, percentages: { a: 58, b: 31, c: 11 }, voted: "a" }));
    render(<Poll pollKey="uso-de-utm" />);
    fireEvent.click(await screen.findByRole("button", { name: "Sim" }));
    expect(await screen.findByText("Você está entre os 58% que responderam ‘Sim’.")).toBeTruthy();
  });

  it("quem já votou vê o resultado direto, sem botões nem novo voto", async () => {
    localStorage.setItem("poll:uso-de-utm", "c");
    PollsService.get.mockResolvedValue(poll({ total: 40, percentages: { a: 50, b: 40, c: 10 } }));
    render(<Poll pollKey="uso-de-utm" />);
    expect(await screen.findByText("Você está entre os 10% que responderam ‘Não’.")).toBeTruthy();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(PollsService.vote).not.toHaveBeenCalled();
  });

  it("o resultado fica numa região aria-live polite", async () => {
    PollsService.get.mockResolvedValue(poll());
    const { container } = render(<Poll pollKey="uso-de-utm" />);
    await screen.findByRole("group");
    expect(container.querySelector('[aria-live="polite"]')).toBeTruthy();
  });

  it("erro no voto (429): avisa, não grava e deixa tentar de novo", async () => {
    PollsService.get.mockResolvedValue(poll());
    PollsService.vote.mockRejectedValue(httpError(429, "Muitas tentativas."));
    render(<Poll pollKey="uso-de-utm" />);
    fireEvent.click(await screen.findByRole("button", { name: "Sim" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/Muitos votos em pouco tempo/);
    expect(localStorage.getItem("poll:uso-de-utm")).toBeNull();
    expect(trackEvent).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Sim" }).disabled).toBe(false);
  });

  it("erro genérico no voto mostra a mensagem padrão", async () => {
    PollsService.get.mockResolvedValue(poll());
    PollsService.vote.mockRejectedValue(new Error("rede"));
    render(<Poll pollKey="uso-de-utm" />);
    fireEvent.click(await screen.findByRole("button", { name: "Sim" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/Não foi possível registrar o voto/);
  });

  it("enquete que não existe (404) avisa o post para esconder o espaço", async () => {
    PollsService.get.mockRejectedValue(httpError(404, "Enquete não encontrada"));
    const onUnavailable = vi.fn();
    render(<Poll pollKey="uso-de-utm" onUnavailable={onUnavailable} />);
    await waitFor(() => expect(onUnavailable).toHaveBeenCalled());
  });

  it("sem localStorage o voto ainda funciona", async () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    PollsService.get.mockResolvedValue(poll());
    PollsService.vote.mockResolvedValue(poll({ total: 4, voted: "a" }));
    render(<Poll pollKey="uso-de-utm" />);
    fireEvent.click(await screen.findByRole("button", { name: "Sim" }));
    expect(await screen.findByText(NOT_ENOUGH)).toBeTruthy();
    spy.mockRestore();
  });
});

describe("PostPolls", () => {
  const setup = (html, enabled = true) => {
    const contentRef = createRef();
    const view = render(
      <>
        <div ref={contentRef} dangerouslySetInnerHTML={{ __html: html }} />
        <PostPolls contentRef={contentRef} html={html} enabled={enabled} />
      </>
    );
    return { ...view, host: () => contentRef.current.querySelector("div[data-poll]") };
  };

  afterEach(() => vi.unstubAllGlobals());

  it("não chama a API enquanto a enquete está longe da tela e monta quando ela aparece", async () => {
    let trigger;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb) {
          trigger = () => cb([{ isIntersecting: true }]);
        }
        observe() {}
        disconnect() {}
      }
    );
    PollsService.get.mockResolvedValue(poll());
    setup('<p>texto</p><div data-poll="uso-de-utm"></div>');
    await act(async () => {});
    expect(PollsService.get).not.toHaveBeenCalled();

    await act(async () => trigger());
    expect(await screen.findByRole("group", { name: "Você já usa UTM?" })).toBeTruthy();
    expect(PollsService.get).toHaveBeenCalledWith("uso-de-utm");
  });

  it("ignora marcador com chave inválida e não monta nada sem enquete no texto", async () => {
    PollsService.get.mockResolvedValue(poll());
    setup('<div data-poll="A b"></div><p>sem enquete</p>');
    await act(async () => {});
    expect(PollsService.get).not.toHaveBeenCalled();
  });

  it("recurso desligado: não monta e esconde o espaço reservado", async () => {
    const { host } = setup('<div data-poll="uso-de-utm"></div>', false);
    await act(async () => {});
    expect(PollsService.get).not.toHaveBeenCalled();
    expect(host().getAttribute("data-poll-state")).toBe("off");
  });

  it("enquete indisponível esconde o espaço reservado", async () => {
    PollsService.get.mockRejectedValue(httpError(404));
    const { host } = setup('<div data-poll="uso-de-utm"></div>');
    await waitFor(() => expect(host().getAttribute("data-poll-state")).toBe("off"));
  });
});
