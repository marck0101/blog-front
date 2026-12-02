import { useEffect, useRef, useState } from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { trackEvent } from "../../utils/analytics";
import {
  adoptVisita,
  CORES,
  dropVisita,
  LARGURAS,
  resetLeitura,
  setPart,
  shareUrl,
  TAMANHOS,
  TEMAS,
  useLeitura,
} from "../../utils/leitura";
import { useSkin } from "../../utils/skin";

// Painel do personalizador de leitura. Carregado só quando o leitor abre (import
// dinâmico em LeituraButton): fora do bundle inicial.
// Cada grupo é um conjunto de rádios nativos: setas, Tab e leitor de tela de graça.
// Alvos de 44 px (min-h-11), foco com anel e sem animação além do que o sistema aceita.

const OPTION =
  "flex min-h-11 min-w-11 flex-1 cursor-pointer select-none items-center justify-center gap-2 rounded-md border " +
  "border-gray-500 px-3 text-sm text-gray-800 dark:border-gray-400 dark:text-gray-100 " +
  "hover:bg-gray-100 dark:hover:bg-gray-800 " +
  "peer-checked:border-transparent peer-checked:[&_.sw]:border-white dark:peer-checked:[&_.sw]:border-gray-950 peer-checked:bg-blue-600 peer-checked:text-white " +
  "dark:peer-checked:bg-blue-400 dark:peer-checked:text-gray-950 " +
  "peer-focus-visible:outline-hidden peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 " +
  "peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-white " +
  "dark:peer-focus-visible:ring-blue-400 dark:peer-focus-visible:ring-offset-gray-900 motion-safe:transition-colors";

function Group({ name, legend, options, value, onChange, children }) {
  return (
    <fieldset className="min-w-0">
      <legend className="skin-meta mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="relative flex min-w-[5.5rem] flex-1">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span className={OPTION}>
              {o.swatch && (
                <span
                  aria-hidden="true"
                  className="sw h-5 w-5 shrink-0 rounded-full border-2 border-gray-500 dark:border-gray-400"
                  style={{ backgroundColor: o.swatch }}
                />
              )}
              {o.label}
            </span>
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}

const BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-gray-500 px-4 text-sm " +
  "text-gray-800 hover:bg-gray-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600 " +
  "focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-gray-400 dark:text-gray-100 " +
  "dark:hover:bg-gray-800 dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-gray-900 motion-safe:transition-colors";

const PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-medium text-white " +
  "hover:bg-blue-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600 " +
  "focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-blue-400 dark:text-gray-950 " +
  "dark:hover:bg-blue-300 dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-gray-900 motion-safe:transition-colors";

export default function LeituraPanel({ id, onClose }) {
  const leitura = useLeitura();
  const era = useSkin() !== "atual"; // Jornal e Terminal: só a largura vale
  const [copied, setCopied] = useState(false);
  const linkRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const change = (part) => (value) => {
    if (value === leitura[part]) return;
    setPart(part, value);
    trackEvent("skin_change", { skin_part: part, skin_value: value });
  };

  const copy = async () => {
    const url = shareUrl(leitura);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      linkRef.current?.select(); // sem permissão para copiar: deixa o link selecionado
    }
    trackEvent("skin_share", { skin_value: url.split("?skin=")[1] });
  };

  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className="mt-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900 sm:p-5"
    >
      <h2 id={`${id}-titulo`} className="text-lg font-bold text-gray-900 dark:text-white">
        Personalizar a leitura
      </h2>

      {leitura.visita && (
        <div role="status" className="mt-3 rounded-md bg-gray-100 p-3 text-sm text-gray-800 dark:bg-gray-800 dark:text-gray-100">
          <p>Você está vendo a skin de um link. Ela vale só nesta visita.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={adoptVisita} className={PRIMARY}>
              Usar esta skin
            </button>
            <button type="button" onClick={dropVisita} className={BUTTON}>
              Voltar à minha
            </button>
          </div>
        </div>
      )}

      {era && (
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
          O estilo atual do blog (Jornal ou Terminal) tem tema, texto e cor próprios. Aqui vale só a largura da coluna;
          para o resto, volte ao Relatório de campo pelo botão de estilo do topo.
        </p>
      )}

      <div className="mt-4 grid gap-5">
        {!era && <Group name="leitura-tema" legend="Tema" options={TEMAS} value={leitura.tema} onChange={change("tema")} />}
        {!era && (
          <Group name="leitura-tam" legend="Tamanho do texto" options={TAMANHOS} value={leitura.tam} onChange={change("tam")} />
        )}
        <Group name="leitura-larg" legend="Largura da coluna" options={LARGURAS} value={leitura.larg} onChange={change("larg")} />
        {!era && <Group name="leitura-cor" legend="Cor de destaque" options={CORES} value={leitura.cor} onChange={change("cor")} />}
      </div>

      {!era && (
        <div className="mt-5 border-t border-gray-200 pt-4 dark:border-gray-700">
          <label htmlFor={`${id}-link`} className="skin-meta text-sm font-semibold text-gray-700 dark:text-gray-200">
            Link com esta skin
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id={`${id}-link`}
              ref={linkRef}
              readOnly
              value={shareUrl(leitura)}
              onFocus={(e) => e.target.select()}
              className="min-h-11 min-w-0 flex-1 rounded-md border border-gray-500 bg-white px-3 text-sm text-gray-800 dark:border-gray-400 dark:bg-gray-950 dark:text-gray-100"
            />
            <button type="button" onClick={copy} className={BUTTON}>
              {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              Copiar link
            </button>
          </div>
          <p role="status" className="mt-2 min-h-5 text-sm text-gray-700 dark:text-gray-200">
            {copied ? "Link copiado. Quem abrir vê o post com esta skin, só nesta visita." : ""}
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={resetLeitura} className={BUTTON}>
          <RotateCcw size={16} aria-hidden="true" />
          Restaurar padrão
        </button>
        <button type="button" onClick={onClose} className={BUTTON}>
          Fechar
        </button>
      </div>
    </section>
  );
}
