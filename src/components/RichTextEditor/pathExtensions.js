import { Extension, Node } from "@tiptap/react";

// Leitura em caminhos (P-28): sem estas extensões o TipTap descarta <section> e
// <div> e os atributos data-path-*, e salvar o post no painel destruiria a
// marcação. O formato está em docs/laboratorio/02-leitura-em-caminhos.md; o
// backend (app/utils/sanitizeHtml.js) só aceita valores [a-z0-9-]{1,40}.
const attr = (name) => ({
  default: null,
  parseHTML: (el) => el.getAttribute(name),
  renderHTML: (attrs) => {
    const value = attrs[camel(name)];
    return value ? { [name]: value } : {};
  },
});
const camel = (n) => n.replace(/-(\w)/g, (_, c) => c.toUpperCase());
const attrs = (names) => Object.fromEntries(names.map((n) => [camel(n), attr(n)]));

export const PathSection = Node.create({
  name: "pathSection",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes: () => attrs(["id", "data-path", "data-path-branch", "data-path-end"]),
  parseHTML: () => [{ tag: "section" }],
  renderHTML: ({ HTMLAttributes }) => ["section", HTMLAttributes, 0],
});

export const PathChoice = Node.create({
  name: "pathChoice",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes: () => attrs(["data-path-choice", "data-path-step"]),
  parseHTML: () => [{ tag: "div[data-path-choice]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", HTMLAttributes, 0],
});

// id nos títulos (âncora de um caminho que aponta para um h2/h3)
export const HeadingId = Extension.create({
  name: "headingId",
  addGlobalAttributes: () => [{ types: ["heading"], attributes: attrs(["id"]) }],
});
