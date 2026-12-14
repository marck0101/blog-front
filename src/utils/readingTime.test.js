import { describe, expect, it } from "vitest";
import { formatMinutes, postReadingMinutes, readingMinutes } from "./readingTime";

const words = (n) => `<p>${Array.from({ length: n }, (_, i) => `palavra${i}`).join(" ")}</p>`;

describe("readingMinutes", () => {
  it("~200 palavras por minuto, arredondado", () => {
    expect(readingMinutes(words(200))).toBe(1);
    expect(readingMinutes(words(500))).toBe(3); // 2,5 → 3
    expect(readingMinutes(words(1000))).toBe(5);
  });

  it("mínimo de 1 minuto, inclusive vazio", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes(words(10))).toBe(1);
  });

  it("tags e &nbsp; não contam como palavras", () => {
    const html = `<h2>Título</h2>${"<b>a</b>&nbsp;".repeat(400)}`;
    expect(readingMinutes(html)).toBe(2); // 401 palavras
  });
});

describe("postReadingMinutes", () => {
  it("usa o valor do backend quando existe", () => {
    expect(postReadingMinutes({ readingMinutes: 7, content: words(10) })).toBe(7);
  });

  it("calcula pelo conteúdo quando falta", () => {
    expect(postReadingMinutes({ content: words(600) })).toBe(3);
  });
});

describe("formatMinutes", () => {
  it.each([
    [0, ""],
    [undefined, ""],
    [25, "25 min"],
    [59, "59 min"],
    [60, "1 h"],
    [70, "1 h 10 min"],
    [125, "2 h 5 min"],
  ])("%s → %j", (min, expected) => {
    expect(formatMinutes(min)).toBe(expected);
  });
});
