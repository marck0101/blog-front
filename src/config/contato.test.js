import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WHATSAPP_DISPLAY, WHATSAPP_NUMBER, WHATSAPP_URL } from "./contato";

// P-20261129-32: o número estava com dígitos trocados (5555963370494) nos 4 sites.
// Este teste falha se o número mudar ou se o errado voltar em qualquer arquivo.
const ERRADO = /963370494|96337-0494/;

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe("contato (WhatsApp)", () => {
  it("o número é o WhatsApp profissional do Marcos", () => {
    expect(WHATSAPP_NUMBER).toBe("5555996337049");
    expect(WHATSAPP_DISPLAY).toBe("(55) 99633-7049");
    expect(WHATSAPP_URL).toBe("https://wa.me/5555996337049");
  });

  it("o número errado não aparece em src/, api/, public/ nem no index.html", () => {
    const all = [...files("src"), ...files("api"), ...files("public"), "index.html"].filter((f) =>
      /\.(jsx?|mjs|json|html|txt|xml)$/.test(f)
    );
    const found = all.filter((f) => !f.endsWith("contato.test.js") && ERRADO.test(readFileSync(f, "utf8")));
    expect(found).toEqual([]);
  });
});
