import { Node, mergeAttributes } from "@tiptap/core";

// Mesmo formato da chave no backend (app/models/poll.model.js)
export const POLL_KEY_RE = /^[a-z0-9-]{3,60}$/;

// Bloco da enquete: <div data-poll="chave"></div>. Sem este nó o TipTap descarta o
// div (não conhece a tag) e o post perderia a enquete ao ser salvo. No leitor, o
// componente Poll monta a enquete neste marcador (components/Poll/PostPolls).
const PollBlock = Node.create({
  name: "pollBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      key: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-poll"),
        renderHTML: (attrs) => (attrs.key ? { "data-poll": attrs.key } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-poll]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes)];
  },

  addCommands() {
    return {
      insertPoll:
        (key) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { key } }),
    };
  },
});

export default PollBlock;
