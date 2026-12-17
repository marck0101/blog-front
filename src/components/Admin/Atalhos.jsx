import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import useDialogFocus from "../../hooks/useDialogFocus";
import { pedirFocoNoConteudo } from "../../utils/adminMenu";

const KEY = "admin-atalhos-de-letra";
const ESPERA_MS = 1500;

const alvo = (e) => (e.target instanceof Element ? e.target : null);
const editorDeTexto = (e) => Boolean(alvo(e)?.closest('[contenteditable]:not([contenteditable="false"])'));
const digitando = (e) =>
  editorDeTexto(e) || Boolean(alvo(e)?.closest('input:not([type="checkbox"]):not([type="radio"]), textarea, select'));

function letrasLigadas() {
  try {
    return localStorage.getItem(KEY) !== "nao";
  } catch {
    return true;
  }
}

function Linha({ teclas, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <dt>{children}</dt>
      <dd className="flex shrink-0 gap-1">
        {teclas.map((t, i) => (
          <kbd key={i} className="min-w-6 text-center rounded-sm border bg-gray-50 dark:bg-gray-800 px-1.5 font-mono text-xs">
            {t}
          </kbd>
        ))}
      </dd>
    </div>
  );
}

function Lista({ destinos, letras, onLetras, onClose }) {
  const ref = useDialogFocus(true, onClose);
  return (
    <div
      className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="atalhos-titulo"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-gray-900 p-5 text-sm shadow-xl space-y-5"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="atalhos-titulo" className="text-lg font-semibold">Atalhos do teclado</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1.5 rounded-sm hover:bg-gray-100 dark:hover:bg-gray-800">
            <X size={18} />
          </button>
        </div>
        <section>
          <h3 className="font-medium mb-1">Em qualquer tela</h3>
          <dl>
            <Linha teclas={["Ctrl", "B"]}>Recolher ou expandir o menu (no texto do post, é negrito)</Linha>
            <Linha teclas={["?"]}>Abrir esta lista</Linha>
          </dl>
        </section>
        <section>
          <h3 className="font-medium mb-1">Ir para uma tela: G e depois a letra</h3>
          <dl className="grid gap-x-8 sm:grid-cols-2">
            {destinos.map((d) => (
              <Linha key={d.to} teclas={["G", d.tecla.toUpperCase()]}>{d.label}</Linha>
            ))}
          </dl>
        </section>
        <section>
          <h3 className="font-medium mb-1">Dentro da tela</h3>
          <dl>
            <Linha teclas={["Tab"]}>Próximo item (com Shift, volta)</Linha>
            <Linha teclas={["Enter"]}>Abrir o link ou acionar o botão</Linha>
            <Linha teclas={["Espaço"]}>Marcar a caixa ou acionar o botão</Linha>
            <Linha teclas={["Esc"]}>Fechar janela ou menu</Linha>
          </dl>
        </section>
        <label className="flex items-center gap-3 border-t pt-4 cursor-pointer">
          <input type="checkbox" name="atalhosDeLetra" checked={letras} onChange={(e) => onLetras(e.target.checked)} />
          <span>Usar os atalhos de letra (? e G). Ctrl+B funciona sempre.</span>
        </label>
      </div>
    </div>
  );
}

/**
 * Atalhos do painel. Os de letra não disparam enquanto se digita, com janela aberta ou quando
 * desligados na lista (WCAG 2.1.4). Ctrl+B no editor do post continua sendo negrito.
 */
export default function Atalhos({ destinos, aberto, onAberto, onMenu }) {
  const navigate = useNavigate();
  const [letras, setLetras] = useState(letrasLigadas);
  const esperandoAte = useRef(0);

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.isComposing || e.repeat) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const tecla = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && tecla === "b") {
        if (editorDeTexto(e)) return;
        e.preventDefault();
        onMenu();
        return;
      }
      if (!letras || e.ctrlKey || e.metaKey || e.altKey || digitando(e)) return;

      if (Date.now() < esperandoAte.current) {
        esperandoAte.current = 0;
        const destino = destinos.find((d) => d.tecla === tecla);
        if (!destino) return;
        e.preventDefault();
        pedirFocoNoConteudo();
        navigate(destino.to);
      } else if (tecla === "g") {
        esperandoAte.current = Date.now() + ESPERA_MS;
      } else if (tecla === "?") {
        e.preventDefault();
        onAberto(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [destinos, letras, navigate, onAberto, onMenu]);

  const mudarLetras = (ligado) => {
    setLetras(ligado);
    try {
      localStorage.setItem(KEY, ligado ? "sim" : "nao");
    } catch {
      /* sem localStorage: vale só nesta tela */
    }
  };

  if (!aberto) return null;
  return <Lista destinos={destinos} letras={letras} onLetras={mudarLetras} onClose={() => onAberto(false)} />;
}
