import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Teclado em janela modal: ao abrir, o foco entra (no `[data-foco]` ou no primeiro item), o Tab não
 * sai dela e, ao fechar, o foco volta para quem abriu. `onEscape` é opcional, para a janela que ainda
 * não trata o Esc. Uso: `const ref = useDialogFocus(open)` e `<div ref={ref} role="dialog">`.
 */
export default function useDialogFocus(open = true, onEscape) {
  const ref = useRef(null);
  const escape = useRef(onEscape);
  useEffect(() => {
    escape.current = onEscape;
  });

  useEffect(() => {
    const node = ref.current;
    if (!open || !node) return;
    const previous = document.activeElement;
    (node.querySelector("[data-foco]") || node.querySelector(FOCUSABLE))?.focus();

    const onKeyDown = (e) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") escape.current?.();
      if (e.key !== "Tab") return;
      const items = [...node.querySelectorAll(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    node.addEventListener("keydown", onKeyDown);
    return () => {
      node.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, [open]);

  return ref;
}
