import { afterEach, describe, expect, it, vi } from "vitest";
import { memoRequest } from "./memo";

afterEach(() => vi.useRealTimers());

describe("memoRequest", () => {
  it("chamadas dentro do TTL compartilham a mesma requisição", async () => {
    const fn = vi.fn().mockResolvedValue("dados");
    const call = memoRequest(fn, 1000);
    const [a, b] = await Promise.all([call(), call()]);
    expect(a).toBe("dados");
    expect(b).toBe("dados");
    expect(fn).toHaveBeenCalledTimes(1);
    expect(call()).toBe(call());
  });

  it("depois do TTL faz uma requisição nova", async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    const call = memoRequest(fn, 1000);
    expect(await call()).toBe(1);
    vi.advanceTimersByTime(999);
    expect(await call()).toBe(1);
    vi.advanceTimersByTime(2);
    expect(await call()).toBe(2);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("falha não fica guardada: a próxima chamada tenta de novo", async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error("rede")).mockResolvedValueOnce("ok");
    const call = memoRequest(fn);
    await expect(call()).rejects.toThrow("rede");
    expect(await call()).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("reset força uma requisição nova", async () => {
    const fn = vi.fn().mockResolvedValueOnce("a").mockResolvedValueOnce("b");
    const call = memoRequest(fn);
    expect(await call()).toBe("a");
    call.reset();
    expect(await call()).toBe("b");
  });

  it("TTL padrão de 60 s", async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockResolvedValue("x");
    const call = memoRequest(fn);
    await call();
    vi.advanceTimersByTime(60_000);
    await call();
    expect(fn).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    await call();
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
