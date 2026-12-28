import { ArrowRight } from "lucide-react";
import { trackEvent } from "../../utils/analytics";
import { KIT_INATIVOS } from "../../config/kitInativos";

/** Oferta do kit clientes inativos no meio do post. O pedido (e-mail) é feito no catálogo. */
export default function KitInativosCard({ postSlug, postCategory }) {
  return (
    <aside
      aria-label={KIT_INATIVOS.titulo}
      data-testid="kit-meio"
      className="skin-card rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6"
    >
      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{KIT_INATIVOS.titulo}</h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{KIT_INATIVOS.texto}</p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{KIT_INATIVOS.detalhe}</p>
      </div>
      {/* Sem noreferrer: o catálogo grava de qual site a pessoa veio */}
      <a
        href={KIT_INATIVOS.url}
        rel="noopener"
        onClick={() =>
          trackEvent("kit_cta_click", {
            link_location: "post_meio",
            item_id: KIT_INATIVOS.id,
            post_slug: postSlug,
            post_category: postCategory,
          })
        }
        className="kit-cta mt-4 sm:mt-0 shrink-0 inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 transition"
      >
        {KIT_INATIVOS.botao}
        <ArrowRight size={16} aria-hidden="true" />
      </a>
    </aside>
  );
}
