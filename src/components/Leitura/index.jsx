import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { trackEvent } from "../../utils/analytics";
import { useFeatures } from "../../utils/features";
import { useLeitura } from "../../utils/leitura";

// O painel é outro arquivo, baixado só quando o leitor abre (ou passa o mouse /
// foca o botão). O botão em si é HTML e CSS: não pesa no carregamento do post.
const loadPanel = () => import("./LeituraPanel");
const LeituraPanel = lazy(loadPanel);

const PANEL_ID = "leitura-painel";

export default function Leitura() {
  const { skins: enabled } = useFeatures(); // mesmo recurso dos estilos (Recursos do blog)
  const { visita } = useLeitura();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  if (!enabled) return null;

  return (
    <div className="mt-4">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onPointerEnter={loadPanel}
        onFocus={loadPanel}
        onClick={() => {
          if (!open) trackEvent("skin_open");
          setOpen((v) => !v);
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gray-500 px-4 text-sm text-gray-800
                   hover:bg-gray-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600
                   focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-gray-400 dark:text-gray-100
                   dark:hover:bg-gray-800 dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-gray-900"
      >
        <span aria-hidden="true" className="font-semibold">
          Aa
        </span>
        {visita ? "Skin de um link: ver opções" : "Personalizar a leitura"}
      </button>
      {open && (
        <Suspense fallback={<p role="status" className="mt-4 text-sm text-gray-600 dark:text-gray-300">Abrindo…</p>}>
          <LeituraPanel id={PANEL_ID} onClose={close} />
        </Suspense>
      )}
    </div>
  );
}
