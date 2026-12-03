import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { saveFeatures } from "../../utils/features";

// Serviços que nunca respondem: basta o cabeçalho de cada tela, que renderiza no carregamento
vi.mock("../../services/api", () => ({
  default: { get: vi.fn(() => new Promise(() => {})), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
const pending = vi.hoisted(() => () => new Proxy({}, { get: () => () => new Promise(() => {}) }));
vi.mock("../../services/posts.service", () => ({ default: pending() }));
vi.mock("../../services/subscriber.service", () => ({ default: pending() }));
vi.mock("../../services/audiences.service", () => ({ default: pending() }));
vi.mock("../../components/Header", () => ({ default: () => null }));
vi.mock("../../hooks/useToast", () => ({ useToast: () => vi.fn() }));

import PostsList from "./PostsList";
import Trash from "./Trash";
import Subscribers from "./Subscribers";

const SUPPORT = {
  posts: /Rascunhos, agendados e publicados\. Abra um post/,
  trash: /Posts e listas de envio excluídos\. Restaure ou apague de vez\./,
  subscribers: /Quem recebe os e-mails do blog, com a origem de cada cadastro\./,
};

function show(ui, path = "/") {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </HelmetProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("cookiesAccepted", "essential");
});
afterEach(cleanup);

describe.each([
  ["Posts", <PostsList key="p" />, "/admin/posts", SUPPORT.posts, /ajuda: posts/i],
  ["Lixeira (públicos)", <Trash key="t" />, "/admin/trash?tipo=publicos", SUPPORT.trash, /ajuda: lixeira/i],
  // carregando, a lixeira de posts só mostra o título (o texto de apoio vem depois dos dados)
  ["Lixeira (posts)", <Trash key="t2" />, "/admin/trash", null, /ajuda: lixeira/i],
  ["Assinantes", <Subscribers key="s" />, "/admin/subscribers", SUPPORT.subscribers, /ajuda: assinantes/i],
])("modo tutorial em %s", (_name, ui, path, support, helpName) => {
  it("desligado (padrão): sem o ? e sem a linha de apoio", () => {
    show(ui, path);
    expect(screen.queryByRole("button", { name: helpName })).toBeNull();
    if (support) expect(screen.queryByText(support)).toBeNull();
  });

  it("ligado: mostra o ? e a linha de apoio", () => {
    act(() => saveFeatures({ adminTutorial: true }));
    show(ui, path);
    expect(screen.getByRole("button", { name: helpName })).toBeTruthy();
    if (support) expect(screen.getAllByText(support).length).toBeGreaterThan(0);
  });
});
