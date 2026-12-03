// Leitura em caminhos (P-28). Roda só em post com [data-path-choice] (import
// dinâmico no Post.jsx). Sem JS, ou com o recurso desligado, o HTML do post é
// um texto normal: todos os trechos visíveis, na ordem. Aqui, com JS, o post
// mostra a escolha e, ao escolher, só o trecho escolhido (atributo `hidden`,
// que o leitor de tela respeita). Marcação: docs/laboratorio/02-leitura-em-caminhos.md.
import { trackEvent } from "./analytics";

const SECTIONS = "section[data-path]";

export function initPaths(root) {
  const sections = [...root.querySelectorAll(SECTIONS)];
  const choices = [...root.querySelectorAll("[data-path-choice]")];
  if (!choices.length || !sections.length) return () => {};

  const steps = {}; // path_id -> escolhas feitas
  const ended = new Set();
  let showAll = false;
  let active = ""; // id da seção mostrada ("" = ainda na escolha)

  const button = document.createElement("button");
  button.type = "button";
  button.hidden = true;
  button.className = "mt-6 text-sm underline text-blue-700 dark:text-blue-300";
  button.textContent = "Mostrar todos os caminhos";

  const hide = (el, on) => {
    el.hidden = on;
  };

  function render() {
    for (const s of sections) hide(s, !showAll && s.id !== active);
    // Escolha dentro de um trecho continua com ele; a de cima some depois de escolher
    for (const c of choices) hide(c, !showAll && Boolean(active) && !c.closest(SECTIONS));
    button.hidden = showAll || !active;
  }

  function show(id, focus) {
    const target = sections.find((s) => s.id === id);
    if (!target) return;
    const changed = active !== id;
    active = id;
    render();
    if (focus && changed) {
      const h = target.querySelector("h2, h3") || target;
      if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
      h.focus();
    }
    const ending = target.dataset.pathEnd;
    const pathId = target.dataset.path;
    if (ending && changed && !ended.has(id)) {
      ended.add(id);
      trackEvent("path_end", { path_id: pathId, ending, steps: steps[pathId] || 0 });
    }
  }

  // Âncora do endereço: dentro de um trecho (ex.: item do sumário) abre o trecho
  function fromHash(focus) {
    if (showAll) return;
    let id = "";
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    if (!id) {
      active = "";
      return render();
    }
    const el = [...root.querySelectorAll("[id]")].find((n) => n.id === id);
    const section = el && (el.closest(SECTIONS) || null);
    if (section) {
      show(section.id, focus);
      if (el !== section) el.scrollIntoView?.();
    }
  }

  function onClick(e) {
    const a = e.target.closest?.("a[href^='#']");
    if (!a) return;
    const target = sections.find((s) => s.id === a.getAttribute("href").slice(1));
    if (!target) return;
    const pathId = target.dataset.path;
    if (target.dataset.pathBranch) {
      const block = a.closest("[data-path-choice]");
      steps[pathId] = (steps[pathId] || 0) + 1;
      trackEvent("path_choice", {
        path_id: pathId,
        choice: target.dataset.pathBranch,
        step: Number(block?.dataset.pathStep) || steps[pathId],
      });
    }
  }

  const onHash = () => fromHash(true);
  button.addEventListener("click", () => {
    showAll = true;
    render();
  });
  root.addEventListener("click", onClick);
  window.addEventListener("hashchange", onHash);
  window.addEventListener("popstate", onHash);
  sections[sections.length - 1].after(button);

  render();
  fromHash(false);

  return () => {
    root.removeEventListener("click", onClick);
    window.removeEventListener("hashchange", onHash);
    window.removeEventListener("popstate", onHash);
    button.remove();
    for (const el of [...sections, ...choices]) el.hidden = false;
  };
}
