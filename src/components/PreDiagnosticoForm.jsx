import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, MessageCircle } from "lucide-react";
import LeadsService from "../services/leads.service";
import { getAttribution } from "../utils/attribution";
import { trackEvent } from "../utils/analytics";
import { errorText } from "../utils/apiError";
import { utmParams } from "../utils/preDiagnostico";
import { PRE_WHATSAPP_URL } from "../seo/preDiagnostico";
import { MESSAGE_MAX, contatoValido, safeRef } from "../utils/preDiagnosticoForm";

const EMPTY = { negocio: "", cidade: "", contato: "", mensagem: "", website: "" };

// Formulário curto do pré-diagnóstico. Fica abaixo do WhatsApp, que continua sendo a
// primeira opção. generate_lead só depois da resposta 2xx da API, sem o contato.
export default function PreDiagnosticoForm({ origin = "", refParam = "", whatsappHref = PRE_WHATSAPP_URL, onWhatsapp }) {
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const negocio = form.negocio.trim();
    const cidade = form.cidade.trim();
    const contato = form.contato.trim();
    if (negocio.length < 2 || cidade.length < 2 || !contato) {
      setError("Preencha o site ou nome do negócio, a cidade e um contato.");
      return;
    }
    if (!contatoValido(contato)) {
      setError("Escreva um e-mail ou um WhatsApp com DDD, por exemplo (55) 99999-0000.");
      return;
    }
    setSending(true);
    setError("");
    const ref = safeRef(refParam);
    try {
      await LeadsService.preDiagnostico({
        negocio,
        cidade,
        contato,
        mensagem: form.mensagem.trim() || undefined,
        website: form.website || undefined,
        source: {
          ...getAttribution(),
          path: window.location.pathname,
          ...(ref ? { ref } : {}),
          ...(origin ? { from: origin } : {}),
        },
      });
      // Só aqui (a API respondeu 2xx). Nunca o contato, o negócio ou a cidade no evento.
      trackEvent(
        "generate_lead",
        {
          lead_source: "pre-diagnostico",
          form_location: "pre_diagnostico",
          ...(origin ? { origin_path: origin } : {}),
          ...(ref ? { ref } : {}),
          ...utmParams(),
        },
        { pixel: "Lead", pixelParams: { content_name: "pre-diagnostico" } }
      );
      setSent(true);
      setForm(EMPTY);
    } catch (err) {
      setError(errorText(err) || "Não consegui enviar agora.");
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="mt-6 rounded-xl border border-green-200 dark:border-green-900 bg-white dark:bg-gray-900 p-5">
        <p className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <CheckCircle2 size={20} className="text-green-600 shrink-0" aria-hidden="true" />
          Pedido recebido.
        </p>
        <p className="mt-2 text-gray-700 dark:text-gray-300">
          Eu faço a análise e te mando o relatório curto em PDF pelo contato que você deixou. Se fizer sentido,
          depois a gente conversa 20 minutos.
        </p>
      </div>
    );
  }

  const label = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";
  return (
    <form id="formulario" onSubmit={handleSubmit} noValidate className="mt-8 space-y-4 relative" aria-labelledby="pre-form-title">
      <h3 id="pre-form-title" className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        Prefere deixar os dados? Eu respondo por onde você indicar.
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pre-negocio" className={label}>
            Site ou nome do negócio <span className="text-red-500" aria-hidden>*</span>
          </label>
          <input id="pre-negocio" name="negocio" required maxLength={200} autoComplete="organization" value={form.negocio} onChange={set("negocio")} className="input" />
        </div>
        <div>
          <label htmlFor="pre-cidade" className={label}>
            Cidade <span className="text-red-500" aria-hidden>*</span>
          </label>
          <input id="pre-cidade" name="cidade" required maxLength={100} autoComplete="address-level2" value={form.cidade} onChange={set("cidade")} className="input" />
        </div>
      </div>
      <div>
        <label htmlFor="pre-contato" className={label}>
          Seu e-mail ou WhatsApp <span className="text-red-500" aria-hidden>*</span>
        </label>
        <input id="pre-contato" name="contato" required maxLength={254} value={form.contato} onChange={set("contato")} className="input" />
      </div>
      <div>
        <label htmlFor="pre-mensagem" className={label}>
          Quer contar algo antes? (opcional)
        </label>
        <textarea id="pre-mensagem" name="mensagem" rows={3} maxLength={MESSAGE_MAX} value={form.mensagem} onChange={set("mensagem")} className="input" />
      </div>

      {/* Armadilha para robôs: gente não vê nem preenche */}
      <div aria-hidden="true" className="absolute left-[-9999px] w-px h-px overflow-hidden">
        <label>
          Site
          <input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
        </label>
      </div>

      <p id="pre-dados" className="text-xs text-gray-500 dark:text-gray-400">
        Uso esses dados só para responder ao seu pedido. Não entram na newsletter. Veja a{" "}
        <Link to="/privacidade" className="underline">política de privacidade</Link>.
      </p>

      {error && (
        <div role="alert" className="text-sm text-red-600 dark:text-red-400">
          <p>{error}</p>
          <p className="mt-1">
            Se preferir, peça pelo{" "}
            <a href={whatsappHref} onClick={onWhatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline font-semibold">
              <MessageCircle size={14} aria-hidden="true" /> WhatsApp
            </a>
            .
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={sending}
        aria-describedby="pre-dados"
        className="px-5 py-2.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {sending ? "Enviando..." : "Enviar pedido"}
      </button>
    </form>
  );
}
