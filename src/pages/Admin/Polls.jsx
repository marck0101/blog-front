import { useCallback, useEffect, useState } from "react";
import { AlertCircle, BarChart3, Check, Copy, Pencil, Plus, Trash2, X } from "lucide-react";
import Header from "../../components/Header";
import PageHelp from "../../components/Admin/PageHelp";
import SEO from "../../components/SEO";
import ConfirmDialog from "../../components/ConfirmDialog";
import PollsService from "../../services/polls.service";
import { errorText } from "../../utils/apiError";
import { useToast } from "../../hooks/useToast";

const KEY_RE = /^[a-z0-9-]{3,60}$/;
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 4;
const embedCode = (key) => `<div data-poll="${key}"></div>`;

// Cria (key livre) ou edita (key travada, quantidade de opções travada: os votos seguem a posição)
function PollForm({ poll, onSaved, onCancel }) {
  const editing = Boolean(poll);
  const [key, setKey] = useState(poll?.key || "");
  const [question, setQuestion] = useState(poll?.question || "");
  const [options, setOptions] = useState(poll ? poll.options.map((o) => o.label) : ["", ""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const setOption = (i, value) => setOptions((list) => list.map((o, j) => (j === i ? value : o)));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const labels = options.map((o) => o.trim());
    if (!editing && !KEY_RE.test(key)) return setError("Chave: 3 a 60 caracteres, só letras minúsculas, números e hífen.");
    if (question.trim().length < 5) return setError("Escreva a pergunta (pelo menos 5 caracteres).");
    if (labels.some((o) => !o)) return setError("Preencha todas as opções ou remova a que está vazia.");
    setBusy(true);
    setError("");
    try {
      const saved = editing
        ? await PollsService.update(poll._id, { question: question.trim(), options: labels })
        : await PollsService.create({ key, question: question.trim(), options: labels });
      onSaved(saved, editing);
    } catch (err) {
      setError(errorText(err) || "Não foi possível salvar. Tente de novo.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border bg-white dark:bg-gray-900 p-4 space-y-4" aria-label={editing ? "Editar enquete" : "Nova enquete"}>
      <h2 className="font-semibold">{editing ? "Editar enquete" : "Nova enquete"}</h2>

      <label className="block text-sm">
        <span className="font-medium">Chave</span>
        <input
          name="key"
          aria-label="Chave"
          value={key}
          onChange={(e) => setKey(e.target.value.toLowerCase())}
          disabled={editing}
          maxLength={60}
          placeholder="uso-de-utm"
          className="input mt-1 disabled:opacity-60"
        />
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {editing ? "A chave não muda depois de criada." : "É o nome da enquete no código do post. Letras minúsculas, números e hífen."}
        </span>
      </label>

      <label className="block text-sm">
        <span className="font-medium">Pergunta</span>
        <input name="question" aria-label="Pergunta" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} placeholder="Você já usa UTM nas campanhas?" className="input mt-1" />
        <span className="text-xs text-gray-500 dark:text-gray-400">Mantenha as opções neutras, sem induzir a resposta.</span>
      </label>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Opções ({MIN_OPTIONS} a {MAX_OPTIONS})</legend>
        {options.map((label, i) => (
          <div key={i} className="flex gap-2">
            <input aria-label={`Opção ${i + 1}`} value={label} onChange={(e) => setOption(i, e.target.value)} maxLength={80} className="input" />
            {!editing && options.length > MIN_OPTIONS && (
              <button type="button" aria-label={`Remover opção ${i + 1}`} onClick={() => setOptions((l) => l.filter((_, j) => j !== i))} className="p-2 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800">
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
        {!editing && options.length < MAX_OPTIONS && (
          <button type="button" onClick={() => setOptions((l) => [...l, ""])} className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
            + Adicionar opção
          </button>
        )}
        {editing && <p className="text-xs text-gray-500 dark:text-gray-400">Dá para ajustar o texto, não a quantidade: os votos seguem a posição da opção.</p>}
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300 flex items-center gap-1.5">
          <AlertCircle size={16} aria-hidden="true" /> {error}
        </p>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
          {busy ? "Salvando..." : "Salvar"}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
          Cancelar
        </button>
      </div>
    </form>
  );
}

function PollCard({ poll, minTotal, onToggle, onEdit, onDelete, onCopy }) {
  return (
    <article className={`rounded-xl border bg-white dark:bg-gray-900 p-4 space-y-3 ${poll.active ? "" : "opacity-75"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold leading-snug">{poll.question}</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            <code>{poll.key}</code> · {poll.total} voto(s) · {poll.active ? "No ar" : "Desligada"}
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" checked={poll.active} onChange={() => onToggle(poll)} aria-label={`Enquete ativa: ${poll.question}`} />
          Ativa
        </label>
      </div>

      <ul className="space-y-1.5">
        {poll.options.map((o) => (
          <li key={o.id} className="text-sm">
            <div className="flex justify-between gap-2">
              <span>{o.label}</span>
              <span className="tabular-nums text-gray-600 dark:text-gray-300">
                {o.count} · {o.percent}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden" aria-hidden="true">
              <div className="h-full bg-blue-500" style={{ width: `${o.percent}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {poll.total < minTotal && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          O leitor só vê a porcentagem a partir de {minTotal} votos. Aqui você vê sempre.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onCopy(poll)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
          <Copy size={14} aria-hidden="true" /> Copiar código do post
        </button>
        <code className="text-xs bg-gray-100 dark:bg-gray-800 rounded-sm px-2 py-1 break-all">{embedCode(poll.key)}</code>
        <span className="ml-auto flex gap-1">
          <button type="button" onClick={() => onEdit(poll)} aria-label={`Editar ${poll.key}`} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => onDelete(poll)} aria-label={`Excluir ${poll.key}`} className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </span>
      </div>
    </article>
  );
}

// Enquetes anônimas de 1 clique: cria, mostra o resultado e dá o código para colar no post
export default function Polls() {
  const showToast = useToast();
  const [polls, setPolls] = useState(null);
  const [minTotal, setMinTotal] = useState(20);
  const [error, setError] = useState("");
  const [form, setForm] = useState(null); // null | "new" | poll
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(() => {
    PollsService.adminList()
      .then((data) => {
        setPolls(data.polls || []);
        if (data.minTotalForPercent) setMinTotal(data.minTotalForPercent);
      })
      .catch((err) => setError(errorText(err) || "Não foi possível carregar as enquetes."));
  }, []);

  useEffect(load, [load]);

  const replace = (saved) => setPolls((list) => list.map((p) => (p._id === saved._id ? saved : p)));

  const saved = (poll, editing) => {
    if (editing) replace(poll);
    else setPolls((list) => [poll, ...list]);
    setForm(null);
    showToast(editing ? "Enquete salva" : "Enquete criada");
  };

  const toggle = async (poll) => {
    try {
      replace(await PollsService.update(poll._id, { active: !poll.active }));
    } catch (err) {
      showToast(errorText(err) || "Não foi possível alterar a enquete", "error");
    }
  };

  const copy = async (poll) => {
    try {
      await navigator.clipboard.writeText(embedCode(poll.key));
      showToast("Código copiado. Cole no post, ou use o botão de enquete do editor.");
    } catch {
      showToast(`Copie manualmente: ${embedCode(poll.key)}`, "error");
    }
  };

  const confirmDelete = async () => {
    const poll = toDelete;
    setToDelete(null);
    try {
      await PollsService.remove(poll._id);
      setPolls((list) => list.filter((p) => p._id !== poll._id));
      showToast("Enquete excluída");
    } catch (err) {
      showToast(errorText(err) || "Não foi possível excluir", "error");
    }
  };

  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Excluir enquete?"
        description="A enquete e a contagem de votos somem de vez, e os posts que a usam deixam de mostrá-la. Isso não pode ser desfeito. Para só tirar do ar, desligue em Ativa."
        confirmText="Excluir"
        type="danger"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
      <main className="admin-content max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BarChart3 size={22} aria-hidden="true" /> Enquetes <PageHelp page="polls" />
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-300 mt-1 max-w-2xl">
              Uma pergunta de 1 clique no meio do post. O voto é anônimo: guardamos só quantas pessoas escolheram cada opção. Para usar, cole o código no texto do post ou use o botão de enquete do editor.
            </p>
          </div>
          {!form && (
            <button type="button" onClick={() => setForm("new")} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">
              <Plus size={16} aria-hidden="true" /> Nova enquete
            </button>
          )}
        </div>

        {form && <PollForm poll={form === "new" ? null : form} onSaved={saved} onCancel={() => setForm(null)} />}

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/20 p-4 flex flex-wrap items-center gap-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
            <button type="button" onClick={() => { setError(""); load(); }} className="ml-auto px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 font-medium">
              Tentar de novo
            </button>
          </div>
        )}

        {polls && polls.length === 0 && !form && (
          <p className="text-sm text-gray-500 dark:text-gray-300 flex items-center gap-2">
            <Check size={16} aria-hidden="true" /> Nenhuma enquete ainda. Crie a primeira em "Nova enquete".
          </p>
        )}

        <div className="space-y-4">
          {polls?.map((poll) => (
            <PollCard key={poll._id} poll={poll} minTotal={minTotal} onToggle={toggle} onEdit={setForm} onDelete={setToDelete} onCopy={copy} />
          ))}
        </div>
      </main>
    </>
  );
}
