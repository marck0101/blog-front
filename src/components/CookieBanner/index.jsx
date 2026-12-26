import { useEffect, useState } from "react";
import { PREFERENCES_EVENT, consentAnswered, consentShared, saveConsentChoice } from "../../utils/analytics";

// Botões do aceite único: Recusar e Aceitar com o mesmo peso visual (mesmo tamanho, borda e cor)
const BOTAO_IGUAL =
  "px-4 py-2 text-sm rounded-lg border border-gray-400 dark:border-gray-500 text-gray-900 dark:text-gray-100 " +
  "bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 transition font-medium";

// Texto comum aos quatro sites quando o aceite único está ligado (mesmo texto no site principal,
// no catálogo e na LP; ver docs/OPERACAO.md, "Aceite único")
function TextoAceiteUnico() {
  return (
    <p className="flex-1 text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
      <strong>Posso medir as visitas?</strong> Uso Google Analytics e Microsoft Clarity só para
      análise, sem anúncios. A escolha vale para os quatro endereços: marck0101.com.br,
      blog.marck0101.com.br, servicos.marck0101.com.br e lp.marck0101.com.br. Para mudar depois, use
      &quot;Preferências de cookies&quot; no rodapé de qualquer um deles. Detalhes na{" "}
      <a href="/privacidade" className="text-blue-600 dark:text-blue-400 underline hover:no-underline">
        Política de Privacidade
      </a>
      .
    </p>
  );
}

// Nada de medição antes da resposta: GA4, Clarity e Pixel só carregam com "all"
// (ver analyticsAllowed). "Preferências de cookies" no rodapé reabre o banner.
export default function CookieBanner() {
  // Lido uma vez, no primeiro render (sem efeito: não renderiza duas vezes)
  const [visible, setVisible] = useState(() => !consentAnswered());
  const unico = consentShared();

  useEffect(() => {
    const open = () => setVisible(true);
    window.addEventListener(PREFERENCES_EVENT, open);
    return () => window.removeEventListener(PREFERENCES_EVENT, open);
  }, []);

  const answer = (level) => {
    saveConsentChoice(level);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="fixed bottom-0 left-0 right-0 z-9999 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 shadow-2xl"
    >
      <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        {unico ? <TextoAceiteUnico /> : <p className="flex-1 text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          Posso medir as visitas (Google Analytics e Microsoft Clarity) e os anúncios
          (Pixel da Meta)? Nada disso é carregado se você recusar. Detalhes na{" "}
          <a
            href="/privacidade"
            className="text-blue-600 dark:text-blue-400 underline hover:no-underline"
          >
            Política de Privacidade
          </a>
          .
        </p>}
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => answer("essential")}
            className={unico ? BOTAO_IGUAL : `px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600
              text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition`}
          >
            Recusar
          </button>
          <button
            type="button"
            onClick={() => answer("all")}
            className={unico ? BOTAO_IGUAL : "px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition font-medium"}
          >
            Aceitar
          </button>
        </div>
      </div>
    </div>
  );
}
