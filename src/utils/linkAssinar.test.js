import { describe, expect, it } from "vitest";
import { linkAssinar, temCaixaDeInscricao } from "./linkAssinar";

describe("linkAssinar", () => {
  it.each(["/blog", "/blog/", "/blog/um-post", "/temas/dashboards-e-bi", "/seasons", "/seasons/ia-na-pratica"])(
    "%s tem a caixa: link para #assinar",
    (p) => {
      expect(temCaixaDeInscricao(p)).toBe(true);
      expect(linkAssinar(p)).toBe("#assinar");
    }
  );

  it.each(["/sobre", "/pre-diagnostico", "/sugestoes", "/favoritos", "/", ""])("%s não tem: link para a home do blog", (p) => {
    expect(linkAssinar(p)).toBe("/blog#assinar");
  });

  it("cabeçalho no post leva à caixa do topo (#assinar-post-topo)", () => {
    expect(linkAssinar("/blog/um-post", { cabecalho: true })).toBe("#assinar-post-topo");
    expect(linkAssinar("/blog/um-post/", { cabecalho: true })).toBe("#assinar-post-topo");
  });

  it("cabeçalho no post, para quem já assina, segue para #assinar (não há caixa do topo)", () => {
    expect(linkAssinar("/blog/um-post", { cabecalho: true, assinante: true })).toBe("#assinar");
  });

  it.each(["/blog", "/temas/dashboards-e-bi", "/seasons", "/seasons/ia-na-pratica"])(
    "cabeçalho fora do post (%s) mantém #assinar",
    (p) => {
      expect(linkAssinar(p, { cabecalho: true })).toBe("#assinar");
    }
  );

  it("rodapé do post (sem cabecalho) continua em #assinar, e páginas sem caixa vão para a home", () => {
    expect(linkAssinar("/blog/um-post")).toBe("#assinar");
    expect(linkAssinar("/sobre", { cabecalho: true })).toBe("/blog#assinar");
  });
});
