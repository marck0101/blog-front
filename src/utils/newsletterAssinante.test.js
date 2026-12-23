import { afterEach, describe, expect, it, vi } from "vitest";
import { CHAVE_ASSINANTE, desmarcarAssinante, jaAssina, marcarAssinante } from "./newsletterAssinante";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("newsletterAssinante", () => {
  it("marca, reconhece e desmarca quem já assina", () => {
    expect(jaAssina()).toBe(false);
    marcarAssinante();
    expect(jaAssina()).toBe(true);
    expect(localStorage.getItem(CHAVE_ASSINANTE)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    desmarcarAssinante();
    expect(jaAssina()).toBe(false);
  });

  it("sem localStorage, segue mostrando as caixas e não quebra", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(() => marcarAssinante()).not.toThrow();
    expect(jaAssina()).toBe(false);
  });
});
