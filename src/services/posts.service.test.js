import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from "./api";
import PostsService from "./posts.service";

const respond = (method, data) => api[method].mockResolvedValue({ data });

beforeEach(() => {
  vi.clearAllMocks();
  for (const m of ["get", "post", "put", "patch", "delete"]) respond(m, undefined);
});

describe("PostsService.getPublished: parâmetros da lista pública", () => {
  it("padrão: página 1, 20 por página, só campos de card", async () => {
    respond("get", { posts: [], total: 0 });
    expect(await PostsService.getPublished()).toEqual({ posts: [], total: 0 });
    expect(api.get).toHaveBeenCalledWith("/posts/published", { params: { page: 1, limit: 20, fields: "card" } });
  });

  it("filtros viram parâmetros; ordenação 'recent' (padrão) não vai", async () => {
    await PostsService.getPublished(2, 10, {
      categories: ["trafego", "seo"],
      search: "ga4",
      dateFrom: "2026-01-01",
      dateTo: "2026-02-01",
      excludePinned: true,
      sort: "popular",
    });
    expect(api.get.mock.calls[0][1].params).toEqual({
      page: 2,
      limit: 10,
      fields: "card",
      sort: "popular",
      categories: "trafego,seo",
      excludePinned: 1,
      search: "ga4",
      dateFrom: "2026-01-01",
      dateTo: "2026-02-01",
    });

    await PostsService.getPublished(1, 20, { sort: "recent" });
    expect(api.get.mock.calls[1][1].params).not.toHaveProperty("sort");
  });
});

describe("PostsService.getAll: parâmetros do painel", () => {
  it("statusFilter conhecido vira status; 'all' não filtra", async () => {
    await PostsService.getAll();
    expect(api.get).toHaveBeenLastCalledWith("/posts", { params: { page: 1, limit: 10 } });
    await PostsService.getAll(1, 10, { statusFilter: "planned" });
    expect(api.get.mock.lastCall[1].params.status).toBe("planned");
    await PostsService.getAll(1, 10, { statusFilter: "inventado" });
    expect(api.get.mock.lastCall[1].params).not.toHaveProperty("status");
  });

  it("status exato tem prioridade; demais filtros e ordenação diferente de 'created'", async () => {
    await PostsService.getAll(3, 50, {
      statusFilter: "draft",
      status: "published",
      season: "t1",
      categories: ["a"],
      search: "x",
      dateFrom: "d1",
      dateTo: "d2",
      sort: "az",
    });
    expect(api.get.mock.lastCall[1].params).toEqual({
      page: 3,
      limit: 50,
      status: "published",
      season: "t1",
      categories: "a",
      search: "x",
      dateFrom: "d1",
      dateTo: "d2",
      sort: "az",
    });
    await PostsService.getAll(1, 10, { sort: "created" });
    expect(api.get.mock.lastCall[1].params).not.toHaveProperty("sort");
  });
});

describe("PostsService: listas normalizadas", () => {
  it.each([
    ["getPinned", "/posts/pinned", { cacheable: true }],
    ["getHighlights", "/posts/highlights", { cacheable: true }],
    ["getTags", "/posts/tags", undefined],
    ["getTrash", "/posts/deleted/all", undefined],
  ])("%s devolve [] quando a API não manda lista", async (method, url, opts) => {
    respond("get", { erro: "x" });
    expect(await PostsService[method]()).toEqual([]);
    if (opts) expect(api.get).toHaveBeenCalledWith(url, opts);
    else expect(api.get).toHaveBeenCalledWith(url);
    respond("get", [{ id: 1 }]);
    expect(await PostsService[method]()).toEqual([{ id: 1 }]);
  });

  it("getRelated e getRevisions escapam o id", async () => {
    respond("get", null);
    expect(await PostsService.getRelated(" a/b ")).toEqual([]);
    expect(api.get).toHaveBeenLastCalledWith("/posts/public/a%2Fb/related", { cacheable: true });
    expect(await PostsService.getRevisions("x?y")).toEqual([]);
    expect(api.get).toHaveBeenLastCalledWith("/posts/x%3Fy/revisions");
  });

  it("getSeasons converte para o formato dos chips", async () => {
    respond("get", [{ slug: "t1", title: "Temporada 1", extra: 1 }]);
    expect(await PostsService.getSeasons()).toEqual([{ slug: "t1", label: "Temporada 1" }]);
    expect(api.get).toHaveBeenCalledWith("/seasons/admin");
  });
});

describe("PostsService: um post", () => {
  it("getPublicById, getById e getBySlug devolvem null sem dado", async () => {
    expect(await PostsService.getPublicById("1")).toBeNull();
    expect(await PostsService.getById(undefined)).toBeNull();
    expect(api.get).toHaveBeenLastCalledWith("/posts/");
    expect(await PostsService.getBySlug("meu post")).toBeNull();
    expect(api.get).toHaveBeenLastCalledWith("/posts/slug/meu%20post", { params: { soft: 1 } });
    respond("get", { slug: "a" });
    expect(await PostsService.getBySlug("a")).toEqual({ slug: "a" });
  });

  it("getSeasonEpisodes escapa o slug da temporada", async () => {
    respond("get", { season: {}, posts: [] });
    await PostsService.getSeasonEpisodes("t 1");
    expect(api.get).toHaveBeenCalledWith("/posts/season/t%201");
  });
});

describe("PostsService: escrita", () => {
  it("create, update e togglePublish", async () => {
    respond("post", { _id: "n" });
    expect(await PostsService.create({ title: "T" })).toEqual({ _id: "n" });
    expect(api.post).toHaveBeenCalledWith("/posts", { title: "T" });

    respond("put", { ok: 1 });
    await PostsService.update("id 1", { title: "U" });
    expect(api.put).toHaveBeenLastCalledWith("/posts/id%201", { title: "U" });
    await PostsService.togglePublish("p", false);
    expect(api.put).toHaveBeenLastCalledWith("/posts/p", { published: false });
  });

  it("publishNow manda status, published e a data atual", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T10:00:00Z"));
    try {
      await PostsService.publishNow("p");
      expect(api.put).toHaveBeenCalledWith("/posts/p", {
        status: "published",
        published: true,
        publishedAt: "2026-12-07T10:00:00.000Z",
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("vitrine: setPinned, setHighlight e getShowcase", async () => {
    await PostsService.setPinned([]);
    expect(api.put).toHaveBeenCalledWith("/posts/showcase/pinned", { ids: [] });
    await PostsService.setHighlight("p", "force");
    expect(api.patch).toHaveBeenCalledWith("/posts/p/highlight", { highlight: "force" });
    respond("get", { pinned: [] });
    expect(await PostsService.getShowcase()).toEqual({ pinned: [] });
  });

  it("lixeira: softDelete, restore e deletePermanent", async () => {
    await PostsService.softDelete("p");
    expect(api.delete).toHaveBeenLastCalledWith("/posts/p");
    await PostsService.restore("p");
    expect(api.patch).toHaveBeenLastCalledWith("/posts/p/restore");
    await PostsService.deletePermanent("p");
    expect(api.delete).toHaveBeenLastCalledWith("/posts/p/hard");
  });

  it("removeImage manda a URL no corpo do DELETE", async () => {
    await PostsService.removeImage("p", "https://img/1.webp");
    expect(api.delete).toHaveBeenCalledWith("/posts/p/images", { data: { imageUrl: "https://img/1.webp" } });
  });

  it("revisões: uma versão e restaurar", async () => {
    respond("get", { version: 2 });
    expect(await PostsService.getRevision("p", 2)).toEqual({ version: 2 });
    expect(api.get).toHaveBeenCalledWith("/posts/p/revisions/2");
    await PostsService.restoreRevision("p", 2);
    expect(api.post).toHaveBeenCalledWith("/posts/p/revisions/2/restore");
  });
});

describe("PostsService: calendário", () => {
  it("getCalendar aceita (ano, mês) ou um intervalo", async () => {
    await PostsService.getCalendar(2026, 12);
    expect(api.get).toHaveBeenLastCalledWith("/posts/calendar", { params: { year: 2026, month: 12 } });
    await PostsService.getCalendar({ from: "2026-12-01", to: "2026-12-07" });
    expect(api.get).toHaveBeenLastCalledWith("/posts/calendar", { params: { from: "2026-12-01", to: "2026-12-07" } });
  });

  it("getHeatmap e getTodayPlanned", async () => {
    await PostsService.getHeatmap(2026);
    expect(api.get).toHaveBeenLastCalledWith("/posts/heatmap", { params: { year: 2026 } });
    respond("get", [{ id: 1 }]);
    expect(await PostsService.getTodayPlanned()).toEqual([{ id: 1 }]);
  });
});

describe("PostsService.engage", () => {
  it("manda o evento e nunca rejeita", async () => {
    api.post.mockRejectedValue(new Error("offline"));
    await expect(PostsService.engage("p 1", "share", "whatsapp")).resolves.toBeUndefined();
    expect(api.post).toHaveBeenCalledWith("/posts/public/p%201/engage", { type: "share", channel: "whatsapp" });
  });
});
