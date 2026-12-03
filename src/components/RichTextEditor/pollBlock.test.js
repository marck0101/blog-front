import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import PollBlock, { POLL_KEY_RE } from "./pollBlock";

const make = (content) => new Editor({ extensions: [StarterKit, PollBlock], content });

describe("pollBlock (editor do post)", () => {
  it("preserva <div data-poll> ao abrir e salvar um post", () => {
    const editor = make('<p>antes</p><div data-poll="uso-de-utm"></div><p>depois</p>');
    expect(editor.getHTML()).toBe('<p>antes</p><div data-poll="uso-de-utm"></div><p>depois</p>');
    editor.destroy();
  });

  it("insertPoll coloca o marcador no texto", () => {
    const editor = make("<p>texto</p>");
    editor.commands.insertPoll("minha-enquete");
    expect(editor.getHTML()).toContain('<div data-poll="minha-enquete"></div>');
    editor.destroy();
  });

  it("a chave segue o mesmo formato do backend", () => {
    expect(POLL_KEY_RE.test("uso-de-utm")).toBe(true);
    expect(POLL_KEY_RE.test("Uso De Utm")).toBe(false);
    expect(POLL_KEY_RE.test("ab")).toBe(false);
  });
});
