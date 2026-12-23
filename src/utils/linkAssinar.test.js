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
});
