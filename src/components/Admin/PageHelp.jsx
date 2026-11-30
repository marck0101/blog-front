import { useId, useState } from "react";
import { HelpCircle } from "lucide-react";
import { ADMIN_PAGES, START_HERE } from "../../config/adminPages";
import { useAdminTutorial } from "../../utils/features";

/**
 * Botão "?" ao lado do H1 das telas do admin. Abre "Para que serve" e "Quando usar",
 * lidos de config/adminPages.js (mesma fonte do menu).
 * page: chave de ADMIN_PAGES, ou "startHere".
 */
export default function PageHelp({ page }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const tutorial = useAdminTutorial();
  const info = page === "startHere" ? START_HERE : ADMIN_PAGES[page];
  if (!tutorial || !info) return null; // modo tutorial desligado: sem o "?"

  return (
    <span className="relative inline-block align-middle ml-2 text-base font-normal">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Ajuda: ${info.label}`}
        title="Para que serve esta tela"
        className="inline-flex items-center justify-center w-6 h-6 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
      >
        <HelpCircle size={18} aria-hidden="true" />
      </button>
      <span
        id={panelId}
        hidden={!open}
        className="absolute left-0 top-full z-20 mt-2 w-72 max-w-[80vw] rounded-lg border bg-white dark:bg-gray-900 p-3 text-sm text-gray-700 dark:text-gray-200 shadow-lg space-y-1"
      >
        <span className="block">
          <strong>Para que serve:</strong> {info.purpose}
        </span>
        <span className="block">
          <strong>Quando usar:</strong> {info.when}
        </span>
      </span>
    </span>
  );
}
