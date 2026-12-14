import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "./api";
import CommentsService from "./comments.service";

beforeEach(() => {
  vi.clearAllMocks();
  for (const m of ["get", "post", "patch", "delete"]) api[m].mockResolvedValue({ data: undefined });
});

describe("CommentsService: leitor", () => {
  it("me devolve o que a API manda", async () => {
    api.get.mockResolvedValue({ data: { enabled: true, reader: null } });
    expect(await CommentsService.me()).toEqual({ enabled: true, reader: null });
    expect(api.get).toHaveBeenCalledWith("/comments/me");
  });

  it("loginUrl leva o caminho de volta escapado", () => {
    const url = CommentsService.loginUrl("/blog/meu-post?x=1#c");
    expect(url).toMatch(/\/comments\/google\/start\?return=%2Fblog%2Fmeu-post%3Fx%3D1%23c$/);
  });

  it("list devolve só os comentários, ou [] sem dado", async () => {
    expect(await CommentsService.list("p 1")).toEqual([]);
    expect(api.get).toHaveBeenCalledWith("/comments/post/p%201");
    api.get.mockResolvedValue({ data: { comments: [{ id: 1 }] } });
    expect(await CommentsService.list("p")).toEqual([{ id: 1 }]);
  });

  it("create manda corpo e resposta-pai (null por padrão)", async () => {
    await CommentsService.create("p", "olá");
    expect(api.post).toHaveBeenLastCalledWith("/comments/post/p", { body: "olá", parentId: null });
    await CommentsService.create("p", "resposta", "c1");
    expect(api.post).toHaveBeenLastCalledWith("/comments/post/p", { body: "resposta", parentId: "c1" });
  });

  it("removeMine devolve {} sem dado", async () => {
    expect(await CommentsService.removeMine("c/1")).toEqual({});
    expect(api.delete).toHaveBeenCalledWith("/comments/mine/c%2F1");
    api.delete.mockResolvedValue({ data: { ok: true, removed: true } });
    expect(await CommentsService.removeMine("c")).toEqual({ ok: true, removed: true });
  });

  it("logout apaga a sessão do leitor", async () => {
    await CommentsService.logout();
    expect(api.delete).toHaveBeenCalledWith("/comments/session");
  });
});

describe("CommentsService: painel", () => {
  it("adminList: padrão pendentes, página 1, sem sort", async () => {
    await CommentsService.adminList();
    expect(api.get).toHaveBeenLastCalledWith("/comments/admin", { params: { status: "pending", page: 1 } });
  });

  it("adminList: post e ordenação diferente de 'recent' entram", async () => {
    await CommentsService.adminList({ status: "approved", page: 2, post: "p1", sort: "oldest" });
    expect(api.get).toHaveBeenLastCalledWith("/comments/admin", {
      params: { status: "approved", page: 2, post: "p1", sort: "oldest" },
    });
  });

  it("pendingCount devolve 0 sem dado", async () => {
    expect(await CommentsService.pendingCount()).toBe(0);
    api.get.mockResolvedValue({ data: { count: 4 } });
    expect(await CommentsService.pendingCount()).toBe(4);
  });

  it("setStatus junta motivo e aviso ao status", async () => {
    await CommentsService.setStatus("c", "rejected", { reason: "spam", notify: true });
    expect(api.patch).toHaveBeenCalledWith("/comments/admin/c", { status: "rejected", reason: "spam", notify: true });
  });

  it("reply e remove", async () => {
    await CommentsService.reply("c", "obrigado");
    expect(api.post).toHaveBeenCalledWith("/comments/admin/c/reply", { body: "obrigado" });
    await CommentsService.remove("c");
    expect(api.delete).toHaveBeenCalledWith("/comments/admin/c");
  });
});
