import { describe, expect, it } from "vitest";
import { everyLabel, historyLink, isStale, jobLabel, jobsSummary, sourceLine, timeAgo } from "./cockpit";

const NOW = new Date("2026-11-27T12:00:00Z").getTime();
const ago = (ms) => new Date(NOW - ms).toISOString();

describe("timeAgo", () => {
  it("escolhe a unidade", () => {
    expect(timeAgo(ago(10_000), NOW)).toBe("agora");
    expect(timeAgo(ago(5 * 60_000), NOW)).toBe("há 5 min");
    expect(timeAgo(ago(3 * 3_600_000), NOW)).toBe("há 3 h");
    expect(timeAgo(ago(2 * 86_400_000), NOW)).toBe("há 2 d");
    expect(timeAgo(null, NOW)).toBe("nunca");
  });
});

describe("isStale", () => {
  it("só passa do dobro esperado", () => {
    expect(isStale({ updatedAt: ago(86_400_000), staleAfterSec: 172_800 }, NOW)).toBe(false);
    expect(isStale({ updatedAt: ago(3 * 86_400_000), staleAfterSec: 172_800 }, NOW)).toBe(true);
  });
  it("tile ao vivo nunca fica velho; sem data e com prazo, fica", () => {
    expect(isStale({ updatedAt: ago(9e9), staleAfterSec: null }, NOW)).toBe(false);
    expect(isStale({ updatedAt: null, staleAfterSec: 100 }, NOW)).toBe(true);
  });
});

describe("sourceLine", () => {
  it("fonte e idade", () => {
    expect(sourceLine({ source: "prospect0101", updatedAt: ago(5 * 60_000) }, NOW)).toBe("prospect0101 · atualizado há 5 min");
    expect(sourceLine({ source: "prospect0101", updatedAt: null }, NOW)).toBe("prospect0101 · sem atualização");
  });
});

describe("jobLabel", () => {
  it("neverRan vira Não conectada (neutra), mesmo se a API disser atrasada", () => {
    for (const status of ["atrasada", "nunca_rodou"]) {
      const l = jobLabel({ status, neverRan: true });
      expect(l.label).toBe("Não conectada");
      expect(l.hint).toMatch(/item C1/);
    }
  });
  it("atrasada, falhou, rodando e ok mantêm o rótulo", () => {
    expect(jobLabel({ status: "atrasada", neverRan: false }).label).toBe("Atrasada");
    expect(jobLabel({ status: "falhou", neverRan: false }).label).toBe("Falhou");
    expect(jobLabel({ status: "rodando", neverRan: false }).label).toBe("Rodando");
    expect(jobLabel({ status: "ok", neverRan: false }).label).toBe("OK");
  });
});

describe("jobsSummary", () => {
  it("não conta Não conectada como problema", () => {
    const jobs = [
      { status: "ok", neverRan: false },
      { status: "atrasada", neverRan: true },
      { status: "atrasada", neverRan: true },
      { status: "atrasada", neverRan: true },
    ];
    expect(jobsSummary(jobs).text).toBe("1 de 4 conectadas · 0 com problema");
    expect(jobsSummary([...jobs, { status: "falhou", neverRan: false }, { status: "atrasada", neverRan: false }]).problema).toBe(2);
  });
});

describe("everyLabel e historyLink", () => {
  it("formata o esperado", () => {
    expect(everyLabel(900)).toBe("15 min");
    expect(everyLabel(3600)).toBe("1 h");
    expect(everyLabel(86400)).toBe("24 h");
    expect(everyLabel(undefined)).toBe("—");
  });
  it("link para a aba Automações focada na rotina", () => {
    expect(historyLink("reports-bot")).toBe("/admin/cockpit/automacoes?job=reports-bot");
  });
});
