import { mergeAttributes } from "@tiptap/core";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";

/**
 * Tabela no texto do post (P-20261203-06): Table, TableRow, TableHeader e
 * TableCell do TipTap.
 *
 * O HTML gravado é o mesmo que o backend guarda: sem style e sem
 * <colgroup> (o sanitizeHtml tira os dois). Se o editor gravasse
 * min-width/colgroup, o texto voltaria do servidor diferente do que saiu do
 * editor e o painel acusaria "alterações não salvas" sem ninguém ter mexido.
 * Por isso também não há redimensionar coluna: a largura arrastada se perderia.
 * O visual do post publicado vem do CSS (.post-content table em global.css).
 */
const CleanTable = Table.extend({
  renderHTML({ HTMLAttributes }) {
    const attrs = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes);
    delete attrs.style;
    return ["table", attrs, ["tbody", 0]];
  },
}).configure({ resizable: false });

export const TableExtensions = [CleanTable, TableRow, TableHeader, TableCell];

// Tabela nova: 3 x 3 com a primeira linha de cabeçalho (th), que o leitor de
// tela anuncia como título da coluna
export const NEW_TABLE = { rows: 3, cols: 3, withHeaderRow: true };
