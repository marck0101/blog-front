// Trava a entidade única (P-20261201-09): o JSON-LD de todas as páginas principais precisa
// trazer a mesma pessoa e o mesmo negócio dos outros 3 sites. Roda no `npm test` do CI.
import { describe, expect, it } from "vitest";
import { aboutSchema } from "./about";
import { AREA_SERVIDA, NEGOCIO_ID, NEGOCIO_TELEFONE, PERFIL_EMPRESA_URL, PERSON_ID } from "./entidade";
import { blogHomeSchema, clusterSchema, postSchema, seasonSchema, seasonsIndexSchema } from "./site";
import { WHATSAPP_NUMBER } from "../config/contato";

const post = { slug: "p", title: "Post", publishedAt: "2026-11-01T00:00:00Z", content: "<p>x</p>", cluster: "trafego-pago-medido" };
const paginas = {
  home: blogHomeSchema([post]),
  sobre: aboutSchema(),
  post: postSchema(post),
  tema: clusterSchema({ slug: "trafego-pago-medido", title: "Tráfego", description: "d" }, post, [post]),
  seasons: seasonsIndexSchema([{ slug: "s", title: "S" }]),
  season: seasonSchema({ slug: "s", title: "S" }, [post]),
};

// Passa pelo JSON como o <script> faz: tem de ser válido e idêntico
const grafo = (schema) => JSON.parse(JSON.stringify(schema))["@graph"] ?? [JSON.parse(JSON.stringify(schema))];

describe("entidade única no JSON-LD do blog", () => {
  it("telefone vem do mesmo número do WhatsApp", () => {
    expect(NEGOCIO_TELEFONE).toBe(`+${WHATSAPP_NUMBER}`);
    expect(NEGOCIO_TELEFONE).toBe("+5555996337049");
  });

  for (const [nome, schema] of Object.entries(paginas)) {
    describe(nome, () => {
      const nos = grafo(schema);
      const negocios = nos.filter((n) => n["@type"] === "ProfessionalService");

      it("tem um único negócio, com o @id esperado e sem address", () => {
        expect(negocios).toHaveLength(1);
        expect(negocios[0]["@id"]).toBe("https://marck0101.com.br/#negocio");
        expect(negocios[0]).not.toHaveProperty("address");
        expect(negocios[0].telephone).toBe(NEGOCIO_TELEFONE);
        expect(negocios[0].founder).toEqual({ "@id": "https://marck0101.com.br/#person" });
      });

      it("areaServed tem os 3 itens combinados", () => {
        expect(negocios[0].areaServed).toEqual(AREA_SERVIDA);
        expect(negocios[0].areaServed.map((a) => a.name)).toEqual(["Santa Rosa", "Região noroeste do Rio Grande do Sul", "Brasil"]);
      });

      it("tem a pessoa com o @id esperado e o sameAs padrão", () => {
        const pessoa = nos.find((n) => n["@type"] === "Person");
        expect(pessoa["@id"]).toBe("https://marck0101.com.br/#person");
        expect(pessoa["@id"]).toBe(PERSON_ID);
        expect(pessoa.sameAs).toContain("https://marck0101.com.br/");
        expect(pessoa.sameAs).not.toContain("");
      });

      it("todo Service aponta o provider para o negócio", () => {
        for (const s of nos.filter((n) => n["@type"] === "Service")) {
          expect(s.provider).toEqual({ "@id": NEGOCIO_ID });
        }
      });
    });
  }

  it("Perfil da Empresa vazio não entra no sameAs (nem string vazia)", () => {
    if (PERFIL_EMPRESA_URL === "") {
      for (const schema of Object.values(paginas)) {
        for (const n of grafo(schema)) {
          if (n.sameAs) expect(n.sameAs.every(Boolean)).toBe(true);
        }
      }
      expect(grafo(paginas.home).find((n) => n["@type"] === "ProfessionalService")).not.toHaveProperty("sameAs");
    }
  });
});
