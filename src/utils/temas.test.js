import { describe, expect, it } from "vitest";
import { TEMAS, temaUrl } from "./temas";
import { CLUSTER_SERVICES } from "./clusterServices";

describe("TEMAS", () => {
  it("tem todos os temas do mapa de serviços (nenhum tema fica sem link no rodapé)", () => {
    expect(TEMAS.map((t) => t.slug).sort()).toEqual(Object.keys(CLUSTER_SERVICES).sort());
  });
  it("monta a URL interna do tema, sem UTM", () => {
    expect(temaUrl("seguranca-na-diretoria")).toBe("/temas/seguranca-na-diretoria");
  });
});
