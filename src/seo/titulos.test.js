import { describe, expect, it } from "vitest";
import { ABOUT_TITLE } from "./about";
import { DESCRIPTION_MAX, TITLE_MAX, clusterTitle, postTitle, seasonDescription, seasonTitle } from "./site";

// Achados da varredura de 06/12/2026: títulos de tema/season passavam de 60
// caracteres e a description da season vinha inteira do painel (até 207).
describe("títulos e descriptions dentro do limite", () => {
  it("tema curto mantém '| Tema | autor'", () => {
    expect(clusterTitle({ title: "Tráfego pago medido" })).toBe("Tráfego pago medido | Tema | Marcos Henrique Corrêa");
  });

  it("tema longo perde o '| Tema' e depois o autor, nunca passa de 60", () => {
    expect(clusterTitle({ title: "Segurança é pauta de diretoria" })).toBe("Segurança é pauta de diretoria | Marcos Henrique Corrêa");
    const longo = "Site rápido, seguro e encontrável no Google e nas IAs";
    expect(clusterTitle({ title: longo })).toBe(longo);
  });

  it("season segue a mesma regra", () => {
    expect(seasonTitle({ title: "IA na prática" })).toBe("IA na prática | Season | Marcos Henrique Corrêa");
    expect(seasonTitle({ title: "Segurança é pauta de diretoria" }).length).toBeLessThanOrEqual(TITLE_MAX);
  });

  it("season longa leva 'Season:' na frente e nunca repete o título do tema de mesmo nome", () => {
    const nome = "Segurança é pauta de diretoria";
    expect(seasonTitle({ title: nome })).toBe("Season: Segurança é pauta de diretoria");
    expect(seasonTitle({ title: nome })).not.toBe(clusterTitle({ title: nome }));
    // Sem "| Season |", mas ainda cabe o autor
    expect(seasonTitle({ title: "x".repeat(27) })).toBe(`Season: ${"x".repeat(27)} | Marcos Henrique Corrêa`);
    expect(seasonTitle({ title: "x".repeat(40) })).toBe(`Season: ${"x".repeat(40)}`);
  });

  it("post sem seo.title continua igual (com autor só se couber)", () => {
    expect(postTitle({ title: "Post curto" })).toBe("Post curto | Marcos Henrique Corrêa");
    expect(postTitle({ title: "x".repeat(50) })).toBe("x".repeat(50));
    expect(postTitle({ title: "y", seo: { title: "Manual" } })).toBe("Manual");
  });

  it("description da season é cortada em 160 e tem fallback", () => {
    const d = seasonDescription({ title: "S", description: "palavra ".repeat(40) });
    expect(d.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(d.endsWith("…")).toBe(true);
    expect(seasonDescription({ title: "S" }, [{}, {}])).toBe("Season com 2 artigos sobre S.");
  });

  it("título da página Sobre cabe em 60", () => {
    expect(ABOUT_TITLE.length).toBeLessThanOrEqual(TITLE_MAX);
  });
});
