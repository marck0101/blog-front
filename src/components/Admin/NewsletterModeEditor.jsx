import { useEffect, useId, useState } from "react";
import { CalendarDays } from "lucide-react";
import NewsletterService from "../../services/newsletter.service";
import { useToast } from "../../hooks/useToast";
import { errorText } from "../../utils/apiError";
import { WEEKDAYS, changedFields } from "../../utils/newsletterSettings";

// Como a newsletter sai: um aviso a cada post (padrão) ou um resumo por semana.
// Nos dois modos vale o limite de 1 e-mail automático por dia por assinante.
export default function NewsletterModeEditor() {
  const showToast = useToast();
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const ids = { subject: useId(), weekday: useId(), links: useId(), title: useId() };

  useEffect(() => {
    NewsletterService.getSettings()
      .then((d) => {
        setSaved(d);
        setForm(d);
      })
      .catch((err) => setLoadError(errorText(err) || "Não foi possível carregar a configuração da newsletter"));
  }, []);

  const set = (k, cast = (v) => v) => (e) => setForm((f) => ({ ...f, [k]: cast(e.target.value) }));
  const changes = saved && form ? changedFields(saved, form) : {};
  const dirty = Object.keys(changes).length > 0;
  const modeChanging = "mode" in changes;

  const save = async (e) => {
    e.preventDefault();
    if (!dirty) return;
    setSaving(true);
    setError("");
    try {
      const data = await NewsletterService.saveSettings(changes);
      setSaved(data);
      setForm(data);
      showToast(
        modeChanging
          ? data.mode === "semanal"
            ? `Newsletter no modo semanal: resumo toda ${WEEKDAYS[data.digestWeekday]}`
            : "Newsletter de volta ao aviso a cada post"
          : "Configuração da newsletter salva"
      );
    } catch (err) {
      setError(errorText(err) || "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  };

  const semanal = form?.mode === "semanal";
  const radio = (value, label, hint) => (
    <label className="flex items-start gap-2 rounded-lg border p-3 cursor-pointer has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 dark:has-[:checked]:bg-blue-950/40">
      <input type="radio" name="newsletter-mode" value={value} checked={form.mode === value} onChange={set("mode")} className="mt-1" />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-gray-500 dark:text-gray-300">{hint}</span>
      </span>
    </label>
  );

  return (
    <section aria-labelledby={ids.title} className="rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4">
      <div>
        <h2 id={ids.title} className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <CalendarDays size={18} aria-hidden="true" /> Como a newsletter sai
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-300 mt-1 max-w-2xl">
          Nos dois modos, cada assinante recebe no máximo 1 e-mail automático por dia. A promessa da caixa de inscrição
          precisa bater com o modo escolhido.
        </p>
      </div>

      {loadError && <p className="text-sm text-red-600 dark:text-red-400">{loadError}</p>}

      {form && (
        <form onSubmit={save} className="space-y-4">
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Modo de envio</legend>
            {radio("post", "Um aviso a cada post", "O e-mail sai quando o post é publicado.")}
            {radio("semanal", "Resumo semanal", "Um e-mail por semana com os posts novos; posts não geram aviso.")}
          </fieldset>

          <fieldset disabled={!semanal} className="grid gap-3 sm:grid-cols-3 disabled:opacity-60">
            <legend className="sr-only">Resumo semanal</legend>
            <label htmlFor={ids.weekday} className="text-sm font-medium">
              Dia do resumo
              <select id={ids.weekday} className="input w-full" value={form.digestWeekday} onChange={set("digestWeekday", Number)}>
                {WEEKDAYS.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor={ids.links} className="text-sm font-medium">
              Links no resumo
              <select id={ids.links} className="input w-full" value={form.digestLinks} onChange={set("digestLinks", Number)}>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </label>
            <label htmlFor={ids.subject} className="sm:col-span-3 text-sm font-medium">
              Assunto do resumo
              <input id={ids.subject} className="input w-full" maxLength={150} value={form.digestSubject} onChange={set("digestSubject")} />
              <span className="block text-xs font-normal text-gray-500 dark:text-gray-300 mt-1">
                Use {"{titulo}"} para colocar o título do post principal da semana.
              </span>
            </label>
          </fieldset>

          {modeChanging && (
            <p className="text-sm text-amber-700 dark:text-amber-300" role="status">
              {form.mode === "semanal"
                ? `A partir de agora, posts publicados não geram aviso. O primeiro resumo sai na próxima ${WEEKDAYS[form.digestWeekday]} que tiver post novo.`
                : "A partir de agora, cada post publicado gera um aviso, e o resumo semanal para."}
            </p>
          )}

          {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={saving || !dirty}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Salvando..." : modeChanging ? (form.mode === "semanal" ? "Passar para o resumo semanal" : "Voltar ao aviso a cada post") : "Salvar"}
          </button>
        </form>
      )}
    </section>
  );
}
