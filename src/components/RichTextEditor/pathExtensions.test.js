import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { HeadingId, PathChoice, PathSection } from "./pathExtensions";

const HTML =
  '<div data-path-choice="p1" data-path-step="1"><p><strong>Qual é a sua hipótese?</strong></p><ul><li><p><a href="#caminho-a">O criativo cansou</a></p></li></ul></div>' +
  '<section id="caminho-a" data-path="p1" data-path-branch="a"><h2 id="a-titulo">Caminho A</h2><p><a href="#final">Ir para o final</a></p></section>' +
  '<section id="final" data-path="p1" data-path-end="final"><h3>Final</h3><p>Texto.</p></section>';

let editor;
afterEach(() => editor?.destroy());

const make = (content) => {
  editor = new Editor({
    extensions: [StarterKit.configure({ link: { openOnClick: false } }), PathSection, PathChoice, HeadingId],
    content,
  });
  return editor;
};

describe("editor: marcação da leitura em caminhos", () => {
  it("preserva section, div de escolha, ids e data-path-* ao carregar e salvar", () => {
    const out = make(HTML).getHTML();
    for (const piece of [
      '<div data-path-choice="p1" data-path-step="1">',
      '<section id="caminho-a" data-path="p1" data-path-branch="a">',
      '<section id="final" data-path="p1" data-path-end="final">',
      '<h2 id="a-titulo">',
      'href="#caminho-a"',
      'href="#final"',
    ]) {
      expect(out).toContain(piece);
    }
  });

  it("é estável: carregar o que saiu dá o mesmo HTML", () => {
    const once = make(HTML).getHTML();
    editor.destroy();
    expect(make(once).getHTML()).toBe(once);
  });

  it("sem as extensões a marcação se perderia (o motivo delas)", () => {
    editor = new Editor({ extensions: [StarterKit], content: HTML });
    expect(editor.getHTML()).not.toContain("data-path");
  });

  it("div comum continua sendo descartado", () => {
    const out = make('<div class="x"><p>a</p></div><p>b</p>').getHTML();
    expect(out).not.toContain("<div");
  });
});
