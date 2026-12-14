import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import api from "./api";

// Adapter falso: nenhuma requisição sai; o teste vê a config final (depois dos
// interceptors) e decide a resposta.
let seen;
let reply;
beforeEach(() => {
  seen = null;
  reply = (config) => Promise.resolve({ data: "ok", status: 200, statusText: "OK", headers: {}, config });
  api.defaults.adapter = (config) => {
    seen = config;
    return reply(config);
  };
});

const fail = (status) => (config) =>
  Promise.reject(new AxiosError("erro", "ERR_BAD_RESPONSE", config, null, { status, data: {}, headers: {}, config }));

describe("api: requisição", () => {
  it("manda cookies e, por padrão, evita cache com _ts e headers no-cache", async () => {
    vi.spyOn(Date, "now").mockReturnValue(12345);
    await api.get("/posts", { params: { page: 2 } });
    expect(seen.withCredentials).toBe(true);
    expect(seen.params).toEqual({ page: 2, _ts: 12345 });
    expect(seen.headers.get("Cache-Control")).toBe("no-cache");
    expect(seen.headers.get("Pragma")).toBe("no-cache");
    vi.restoreAllMocks();
  });

  it("cacheable: sem _ts e sem os headers no-cache", async () => {
    await api.get("/categories", { cacheable: true });
    expect(seen.params).toBeUndefined();
    expect(seen.headers.has("Cache-Control")).toBe(false);
    expect(seen.headers.has("Pragma")).toBe(false);
  });
});

describe("api: 401 no painel", () => {
  let location;
  const at = (pathname) => {
    location = { pathname, href: `http://localhost${pathname}` };
    vi.spyOn(window, "location", "get").mockReturnValue(location);
  };
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("sessão expirada no meio do painel: limpa o usuário e volta para o login", async () => {
    at("/admin/posts");
    localStorage.setItem("user", "1");
    reply = fail(401);
    await expect(api.get("/posts")).rejects.toMatchObject({ response: { status: 401 } });
    expect(localStorage.getItem("user")).toBeNull();
    expect(location.href).toBe("/admin/login");
  });

  it("rotas /auth/* tratam o próprio 401", async () => {
    at("/admin/posts");
    reply = fail(401);
    await expect(api.get("/auth/session")).rejects.toBeTruthy();
    expect(location.href).toBe("http://localhost/admin/posts");
  });

  it("fora do painel ou já na tela de login: não redireciona", async () => {
    reply = fail(401);
    at("/blog");
    await expect(api.get("/posts")).rejects.toBeTruthy();
    expect(location.href).toBe("http://localhost/blog");
    at("/admin/login");
    await expect(api.get("/posts")).rejects.toBeTruthy();
    expect(location.href).toBe("http://localhost/admin/login");
  });

  it("outros erros só repassam", async () => {
    at("/admin/posts");
    localStorage.setItem("user", "1");
    reply = fail(500);
    await expect(api.get("/posts")).rejects.toMatchObject({ response: { status: 500 } });
    expect(localStorage.getItem("user")).toBe("1");
  });

  it("sem localStorage: ainda redireciona", async () => {
    at("/admin");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    reply = fail(401);
    await expect(api.get("/posts")).rejects.toBeTruthy();
    expect(location.href).toBe("/admin/login");
  });
});
