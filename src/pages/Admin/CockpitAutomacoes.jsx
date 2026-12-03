import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Activity } from "lucide-react";
import Header from "../../components/Header";
import SEO from "../../components/SEO";
import CockpitNav from "../../components/CockpitNav";
import { Loading, Skeleton } from "../../components/Skeleton";
import ConfirmDialog from "../../components/ConfirmDialog";
import CockpitChanges from "../../components/CockpitChanges";
import { useToast } from "../../hooks/useToast";
import CockpitService from "../../services/cockpit.service";
import { errorText } from "../../utils/apiError";
import { BRICK, NOTE, TIME_UNITS, duration, everyLabel, graceLabel, jobChangeLines, jobChanges, jobLabel, num, secToParts, timeAgo } from "../../utils/cockpit";

const RUN_STATUS = { ok: "OK", fail: "Falhou", start: "Iniciada" };
const fmtDate = (d) => (d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

// Número + unidade (minutos, horas, dias) de um tempo da agenda
function TimeField({ id, label, value, onChange, error }) {
  return (
    <fieldset className="space-y-1">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex gap-2">
        <label htmlFor={`${id}-valor`} className="sr-only">{label}: quantidade</label>
        <input
          id={`${id}-valor`}
          inputMode="decimal"
          className="input w-24 tabular-nums"
          value={value.value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-erro` : undefined}
          onChange={(e) => onChange({ ...value, value: e.target.value })}
        />
        <label htmlFor={`${id}-unidade`} className="sr-only">{label}: unidade</label>
        <select id={`${id}-unidade`} className="input w-32" value={value.unit} onChange={(e) => onChange({ ...value, unit: e.target.value })}>
          {TIME_UNITS.map((u) => <option key={u.key} value={u.key}>{u.label}</option>)}
        </select>
      </div>
      {error && <p id={`${id}-erro`} role="alert" className={`text-sm ${BRICK}`}>{error}</p>}
    </fieldset>
  );
}

// Editar nome e agenda esperada de uma rotina; salva só o que mudou, depois do "Tem certeza?"
function AgendaEditor({ job, onSaved, onClose }) {
  const toast = useToast();
  const id = useId();
  const [form, setForm] = useState(() => ({ label: job.label, every: secToParts(job.expectedEverySec), grace: secToParts(job.graceSec || 0) }));
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(null); // body aguardando confirmação
  const [saving, setSaving] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const { body, errors: errs } = jobChanges(job, form);
    setErrors(errs);
    setNotice("");
    if (Object.keys(errs).length) return;
    if (!Object.keys(body).length) return setNotice("Nada mudou.");
    setPending(body);
  };

  const confirm = async () => {
    const body = pending;
    setPending(null);
    setSaving(true);
    try {
      await CockpitService.updateJob(job.job, body);
      toast("Agenda da rotina salva", "success");
      onSaved();
    } catch (err) {
      toast(errorText(err) || "Erro ao salvar a rotina", "error");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} aria-label={`Agenda de ${job.label}`} className="space-y-3 rounded-lg border border-dashed p-4" noValidate>
      <div className="space-y-1">
        <label htmlFor={`${id}-nome`} className="block text-sm font-medium">Nome</label>
        <input
          id={`${id}-nome`}
          className="input w-full"
          maxLength={80}
          value={form.label}
          aria-invalid={errors.label ? true : undefined}
          aria-describedby={errors.label ? `${id}-nome-erro` : undefined}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
        />
        {errors.label && <p id={`${id}-nome-erro`} role="alert" className={`text-sm ${BRICK}`}>{errors.label}</p>}
      </div>
      <TimeField id={`${id}-esperado`} label="Esperado a cada" value={form.every} error={errors.every} onChange={(every) => setForm({ ...form, every })} />
      <TimeField id={`${id}-folga`} label="Folga" value={form.grace} error={errors.grace} onChange={(grace) => setForm({ ...form, grace })} />
      <p className={`text-xs ${NOTE}`}>Atrasada = sem sinal de OK depois do esperado mais a folga.</p>
      {notice && <p role="status" className={`text-sm ${NOTE}`}>{notice}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-50">
          {saving ? "Salvando..." : "Salvar"}
        </button>
        <button type="button" disabled={saving} onClick={onClose} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 text-sm">
          Cancelar
        </button>
      </div>
      <ConfirmDialog
        open={pending !== null}
        type="info"
        title={`Mudar a rotina ${job.label}?`}
        description="O status de atrasada passa a usar a nova agenda, aqui e em Hoje."
        confirmText="Salvar rotina"
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      >
        {pending && <CockpitChanges lines={jobChangeLines(job, pending)} />}
      </ConfirmDialog>
    </form>
  );
}

function Rotina({ job, focused, onSaved }) {
  const [editing, setEditing] = useState(false);
  const focusDone = useRef(false); // foca o cartão do link só uma vez, não a cada render
  const s = jobLabel(job);
  return (
    <article
      aria-label={job.label}
      id={`job-${job.job}`}
      tabIndex={-1}
      data-focused={focused ? "true" : undefined}
      ref={(el) => {
        if (el && focused && !focusDone.current) {
          focusDone.current = true;
          el.focus({ preventScroll: true });
          if (el.scrollIntoView) el.scrollIntoView({ block: "start" });
        }
      }}
      className={`rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-3 ${focused ? "ring-2 ring-blue-600 dark:ring-blue-400" : ""}`}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{job.label} <span className={`font-mono text-xs font-normal ${NOTE}`}>{job.job}</span></h2>
        <span className={`inline-flex items-center gap-1 font-semibold ${s.tone}`}>
          <span aria-hidden="true">{s.symbol}</span> {s.label}
        </span>
      </header>
      <p className={`text-sm ${NOTE}`}>
        Esperado a cada {everyLabel(job.expectedEverySec)} (folga: {graceLabel(job.graceSec || 0)}).{" "}
        Último sinal: {job.neverRan ? "nunca" : timeAgo(job.lastRunAt)}.
      </p>
      {s.hint && <p className={`text-sm ${NOTE}`}>{s.hint}</p>}
      {job.lastError && <p className={`text-sm font-medium ${BRICK}`}>Erro: {job.lastError}</p>}
      {editing ? (
        <AgendaEditor
          job={job}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            onSaved();
          }}
        />
      ) : (
        <button type="button" onClick={() => setEditing(true)} className="text-sm text-blue-700 dark:text-blue-300 hover:underline" aria-label={`Editar agenda de ${job.label}`}>
          Editar agenda
        </button>
      )}
      {job.runs.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Últimas execuções de {job.label}</caption>
            <thead>
              <tr className={`text-left text-xs ${NOTE}`}>
                <th scope="col" className="py-1 pr-3 font-medium">Início</th>
                <th scope="col" className="py-1 pr-3 font-medium">Resultado</th>
                <th scope="col" className="py-1 pr-3 font-medium text-right">Duração</th>
                <th scope="col" className="py-1 font-medium text-right">Itens</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-800">
              {job.runs.map((r, i) => (
                <tr key={`${r.startedAt}-${i}`}>
                  <td className="py-1 pr-3 tabular-nums">{fmtDate(r.startedAt)}</td>
                  <td className={`py-1 pr-3 ${r.status === "fail" ? `font-semibold ${BRICK}` : ""}`}>
                    <span aria-hidden="true">{r.status === "fail" ? "✕ " : r.status === "ok" ? "✓ " : "… "}</span>
                    {RUN_STATUS[r.status] || r.status}
                    {r.error && <span className="block text-xs font-normal">{r.error}</span>}
                  </td>
                  <td className="py-1 pr-3 text-right tabular-nums">{duration(r.durationMs)}</td>
                  <td className="py-1 text-right tabular-nums">{num(r.items)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

export default function CockpitAutomacoes() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const focusJob = useSearchParams()[0].get("job");

  const load = useCallback(
    () =>
      CockpitService.getAutomacoes()
        .then(setData)
        .catch((err) => setError(errorText(err) || "Não foi possível carregar as automações")),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />
      <main className="admin-content max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <CockpitNav />
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Activity size={22} aria-hidden="true" /> Automações</h1>
          <p className={`text-sm mt-1 ${NOTE}`}>
            Rotinas que rodam sozinhas. Atrasada = silêncio além do esperado mais a folga. Falha ou atraso também aparece em Hoje.
          </p>
        </div>

        {error && <p role="alert" className={`text-sm ${BRICK}`}>{error}</p>}

        {!data && !error && (
          <Loading label="Carregando as automações" className="grid gap-5 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-48" rounded="rounded-xl" />)}
          </Loading>
        )}

        {data && <div className="grid gap-5 md:grid-cols-2">{data.jobs.map((j) => <Rotina key={j.job} job={j} focused={j.job === focusJob} onSaved={load} />)}</div>}
      </main>
    </>
  );
}
