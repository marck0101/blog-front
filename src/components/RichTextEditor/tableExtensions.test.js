import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { afterEach, describe, expect, it } from "vitest";
import { NEW_TABLE, TableExtensions } from "./tableExtensions";

// Mesmas extensões de texto do RichTextEditor, mais a tabela
let editor;
const make = (content) => {
  editor = new Editor({
    extensions: [StarterKit, TextAlign.configure({ types: ["heading", "paragraph"] }), ...TableExtensions],
    content,
  });
  return editor;
};
afterEach(() => editor?.destroy());

const count = (html, tag) => (html.match(new RegExp(`<${tag}[\\s>]`, "g")) || []).length;

// Como o Cowork salvou pela API em 03/12: thead/tbody, scope e style
const FROM_API =
  '<p>Antes</p><table style="width:100%"><thead><tr><th scope="col">Faixa</th><th scope="col">Tokens por mês</th><th scope="col">Exemplo de uso</th></tr></thead>' +
  "<tbody><tr><td>Pequena</td><td>até 1 milhão</td><td>chat de atendimento</td></tr>" +
  "<tr><td>Média</td><td>1 a 10 milhões</td><td>resumo de documentos</td></tr></tbody></table><p>Depois</p>";

// O que o backend guarda depois do sanitizeHtml (blog-backend, tests/security/sanitize-html.test.mjs)
const STORED =
  "<table><tbody>" +
  '<tr><th colspan="1" rowspan="1"><p>Faixa</p></th><th colspan="2" rowspan="1"><p>Tokens por mês</p></th></tr>' +
  '<tr><td colspan="1" rowspan="1"><p>Pequena</p></td><td colspan="1" rowspan="1"><p>até 1 milhão</p></td><td colspan="1" rowspan="1"><p><strong>uso</strong></p></td></tr>' +
  "</tbody></table>";

describe("tabela no editor do post (P-20261203-06)", () => {
  it("tabela salva pela API abre com linhas e colunas, não como células coladas", () => {
    const html = make(FROM_API).getHTML();
    expect(count(html, "table")).toBe(1);
    expect(count(html, "tr")).toBe(3);
    expect(count(html, "th")).toBe(3);
    expect(count(html, "td")).toBe(6);
    expect(html).toContain("<th><p>Tokens por mês</p></th>");
    expect(html).toContain("<td><p>1 a 10 milhões</p></td>");
    expect(html).not.toContain("FaixaTokens por mês");
    expect(html.startsWith("<p>Antes</p><table>")).toBe(true);
    expect(html.endsWith("</table><p>Depois</p>")).toBe(true);
  });

  it("o HTML que sai do editor não tem style nem colgroup (o backend tiraria)", () => {
    const html = make(FROM_API).getHTML();
    expect(html).not.toMatch(/style=|<colgroup|<col[\s>]/);
  });

  it("continua igual depois de salvar e abrir de novo", () => {
    const first = make(FROM_API).getHTML();
    editor.destroy();
    const second = make(first).getHTML();
    expect(second).toBe(first);
  });

  it("abre o HTML guardado pelo backend sem perder célula mesclada nem formatação", () => {
    const html = make(STORED).getHTML();
    expect(html).toContain('<th colspan="2"><p>Tokens por mês</p></th>');
    expect(html).toContain("<td><p><strong>uso</strong></p></td>");
    expect(count(html, "th")).toBe(2);
    expect(count(html, "td")).toBe(3);
    expect(make(html).getHTML()).toBe(html);
  });

  it("inserir tabela cria 3 x 3 com a primeira linha de cabeçalho", () => {
    make("<p>texto</p>");
    editor.commands.setTextSelection(1);
    expect(editor.commands.insertTable(NEW_TABLE)).toBe(true);
    const html = editor.getHTML();
    expect(count(html, "tr")).toBe(3);
    expect(count(html, "th")).toBe(3);
    expect(count(html, "td")).toBe(6);
    expect(html).not.toMatch(/style=|<colgroup/);
  });

  it("os comandos da barra funcionam dentro da tabela", () => {
    make("<p>texto</p>");
    editor.commands.insertTable(NEW_TABLE);
    expect(editor.isActive("table")).toBe(true);

    editor.commands.addRowAfter();
    expect(count(editor.getHTML(), "tr")).toBe(4);
    editor.commands.addColumnAfter();
    expect(count(editor.getHTML(), "th")).toBe(4);
    editor.commands.deleteColumn();
    expect(count(editor.getHTML(), "th")).toBe(3);
    editor.commands.deleteRow();
    expect(count(editor.getHTML(), "tr")).toBe(3);

    editor.commands.deleteTable();
    expect(count(editor.getHTML(), "table")).toBe(0);
  });
});
