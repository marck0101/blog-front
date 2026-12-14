import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aiSource, captureAttribution, getAttribution } from "./attribution";

const setLocation = (url) => window.history.replaceState(null, "", url);
const setReferrer = (value) => vi.spyOn(document, "referrer", "get").mockReturnValue(value);

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  setLocation("/");
});

describe("captureAttribution", () => {
  it("grava a primeira página da sessão com UTMs e o domínio de origem", () => {
    setLocation("/blog/post-a?utm_source=newsletter&utm_medium=email&utm_campaign=dez");
    setReferrer("https://www.google.com/search?q=x");
    captureAttribution();
    expect(getAttribution()).toEqual({
      landingPath: "/blog/post-a",
      referrer: "www.google.com",
      utmSource: "newsletter",
      utmMedium: "email",
      utmCampaign: "dez",
    });
  });

  it("só a primeira página conta: navegações seguintes não sobrescrevem", () => {
    setLocation("/primeira");
    setReferrer("");
    captureAttribution();
    setLocation("/segunda?utm_source=x");
    captureAttribution();
    expect(getAttribution().landingPath).toBe("/primeira");
    expect(getAttribution().utmSource).toBe("");
  });

  it("navegação interna (mesmo domínio) não vira referrer", () => {
    setLocation("/blog");
    setReferrer(`${window.location.origin}/outra`);
    captureAttribution();
    expect(getAttribution().referrer).toBe("");
  });

  it("sem sessionStorage: segue sem gravar nem lançar", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(() => captureAttribution()).not.toThrow();
    expect(getAttribution()).toEqual({});
  });

  it("valor corrompido na sessão: getAttribution devolve {}", () => {
    sessionStorage.setItem("landing-attribution", "{nao-json");
    expect(getAttribution()).toEqual({});
  });
});

describe("aiSource", () => {
  it.each([
    [{ referrer: "chatgpt.com" }, "chatgpt"],
    [{ referrer: "chat.openai.com" }, "chatgpt"],
    [{ utmSource: "ChatGPT.com" }, "chatgpt"],
    [{ referrer: "www.perplexity.ai" }, "perplexity"],
    [{ referrer: "claude.ai" }, "claude"],
    [{ referrer: "gemini.google.com" }, "gemini"],
    [{ referrer: "copilot.microsoft.com" }, "copilot"],
    [{ referrer: "chat.deepseek.com" }, "deepseek"],
    [{ referrer: "meta.ai" }, "meta_ai"],
    [{ referrer: "grok.com" }, "grok"],
  ])("%o → %s", (input, expected) => {
    expect(aiSource(input)).toBe(expected);
  });

  it("domínios parecidos ou buscadores comuns não contam", () => {
    expect(aiSource({ referrer: "notchatgpt.com.br" })).toBe("");
    expect(aiSource({ referrer: "www.google.com" })).toBe("");
    expect(aiSource({ referrer: "claude.ai.evil.com" })).toBe("");
    expect(aiSource({})).toBe("");
  });

  it("sem argumento usa a origem gravada na sessão", () => {
    sessionStorage.setItem("landing-attribution", JSON.stringify({ referrer: "", utmSource: "perplexity.ai" }));
    expect(aiSource()).toBe("perplexity");
  });
});
