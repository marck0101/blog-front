import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { ok: 1 } }),
    post: vi.fn().mockResolvedValue({ data: { ok: 2 } }),
    patch: vi.fn().mockResolvedValue({ data: { ok: 3 } }),
    delete: vi.fn().mockResolvedValue({}),
  },
}));

import api from "./api";
import PollsService from "./polls.service";

describe("PollsService", () => {
  afterEach(() => vi.clearAllMocks());

  it("get lê o resultado público (cacheável) com a chave escapada", async () => {
    expect(await PollsService.get("uso-de-utm")).toEqual({ ok: 1 });
    expect(api.get).toHaveBeenCalledWith("/polls/uso-de-utm", { cacheable: true });
    await PollsService.get("a/b");
    expect(api.get.mock.calls[1][0]).toBe("/polls/a%2Fb");
  });

  it("vote envia só a opção escolhida", async () => {
    await PollsService.vote("uso-de-utm", "b");
    expect(api.post).toHaveBeenCalledWith("/polls/uso-de-utm/vote", { optionId: "b" });
  });

  it("painel: lista, cria, edita e exclui", async () => {
    await PollsService.adminList();
    await PollsService.create({ key: "abc", question: "Pergunta?", options: ["a", "b"] });
    await PollsService.update("123", { active: false });
    await PollsService.remove("123");
    expect(api.get).toHaveBeenCalledWith("/polls/admin");
    expect(api.post).toHaveBeenCalledWith("/polls/admin", { key: "abc", question: "Pergunta?", options: ["a", "b"] });
    expect(api.patch).toHaveBeenCalledWith("/polls/admin/123", { active: false });
    expect(api.delete).toHaveBeenCalledWith("/polls/admin/123");
  });
});
