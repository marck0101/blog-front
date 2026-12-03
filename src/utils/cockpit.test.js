import { describe, expect, it } from "vitest";
import { everyLabel, graceLabel, historyLink, isStale, jobChangeLines, jobChanges, jobLabel, jobsSummary, parseBrl, partsToSec, secToParts, sourceLine, timeAgo } from "./cockpit";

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

describe("Cockpit: configurar meta e agenda", () => {
  it("secToParts escolhe a maior unidade exata e partsToSec volta", () => {
    expect(secToParts(86400)).toEqual({ value: "1", unit: "d" });
    expect(secToParts(7200)).toEqual({ value: "2", unit: "h" });
    expect(secToParts(5400)).toEqual({ value: "90", unit: "min" });
    expect(secToParts(0)).toEqual({ value: "0", unit: "min" });
    expect(partsToSec({ value: "1,5", unit: "h" })).toBe(5400);
    expect(partsToSec({ value: "2", unit: "d" })).toBe(172800);
    expect(partsToSec({ value: "", unit: "h" })).toBeNaN();
    expect(partsToSec({ value: "-1", unit: "h" })).toBeNaN();
    expect(partsToSec({ value: "abc", unit: "min" })).toBeNaN();
  });

  it("parseBrl aceita ponto de milhar, vírgula e R$", () => {
    expect(parseBrl("15000")).toBe(15000);
    expect(parseBrl("15.000")).toBe(15000);
    expect(parseBrl("R$ 20.000,50")).toBe(20000.5);
    expect(parseBrl("")).toBeNaN();
    expect(parseBrl("-5")).toBeNaN();
    expect(parseBrl("dez mil")).toBeNaN();
  });

  const job = { job: "x", label: "Rotina X", expectedEverySec: 86400, graceSec: 3600 };
  const form = (over = {}) => ({ label: "Rotina X", every: { value: "1", unit: "d" }, grace: { value: "1", unit: "h" }, ...over });

  it("jobChanges manda só o que mudou", () => {
    expect(jobChanges(job, form())).toEqual({ body: {}, errors: {} });
    expect(jobChanges(job, form({ every: { value: "12", unit: "h" } })).body).toEqual({ expectedEverySec: 43200 });
    expect(jobChanges(job, form({ label: "  Novo nome  ", grace: { value: "0", unit: "min" } })).body).toEqual({ label: "Novo nome", graceSec: 0 });
    expect(jobChanges({ ...job, graceSec: undefined }, form({ grace: { value: "0", unit: "min" } })).body).toEqual({});
  });

  it("jobChanges recusa fora dos limites da API", () => {
    expect(jobChanges(job, form({ label: " " })).errors.label).toBeTruthy();
    expect(jobChanges(job, form({ every: { value: "30", unit: "min" } })).errors).toEqual({});
    expect(jobChanges(job, form({ every: { value: "0", unit: "min" } })).errors.every).toMatch(/1 minuto e 31 dias/);
    expect(jobChanges(job, form({ every: { value: "32", unit: "d" } })).errors.every).toBeTruthy();
    expect(jobChanges(job, form({ grace: { value: "x", unit: "h" } })).errors.grace).toBeTruthy();
    expect(jobChanges(job, form({ label: "" })).body).toEqual({});
  });

  it("jobChangeLines mostra antes e depois em texto", () => {
    expect(jobChangeLines(job, { expectedEverySec: 43200, graceSec: 0 })).toEqual([
      { field: "Esperado a cada", before: "24 h", after: "12 h" },
      { field: "Folga", before: "1 h", after: "sem folga" },
    ]);
    expect(graceLabel(900)).toBe("15 min");
  });
});
