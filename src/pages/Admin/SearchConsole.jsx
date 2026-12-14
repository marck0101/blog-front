import { useEffect, useState } from "react";
import { AlertCircle, Check, ExternalLink, RefreshCw, SearchCheck } from "lucide-react";
import Header from "../../components/Header";
import PageHelp from "../../components/Admin/PageHelp";
import SEO from "../../components/SEO";
import SearchConsoleService from "../../services/searchConsole.service";
import { errorText } from "../../utils/apiError";
import { useToast } from "../../hooks/useToast";

const SEARCH_CONSOLE_URL = "https://search.google.com/search-console";
const formatDate = (value) => (value ? new Date(value).toLocaleDateString("pt-BR") : "—");
const DAY = 24 * 60 * 60 * 1000;

const ESTADOS = {
  indexado: { label: "Indexado", cls: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" },
  detectado: { label: "Detectado, não indexado", cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" },
  rastreado: { label: "Rastreado, não indexado", cls: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300" },
  outro: { label: "Outro", cls: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200" },
};

// Estado a mostrar: o último válido; sem ele, erro (se houve tentativa) ou "Não checado"
function estadoDe(post) {
  const sc = post.searchConsole || {};
  if (sc.estado && ESTADOS[sc.estado]) return ESTADOS[sc.estado];
  if (sc.erro?.mensagem) return { label: "Erro", cls: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" };
  return { label: "Não checado", cls: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" };
}

const ORIGEM = { auto: "Automático", manual: "Manual" };

export default function SearchConsole() {
  const showToast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [running, setRunning] = useState(false);
  const [cotaRecente, setCotaRecente] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    SearchConsoleService.status()
      .then((res) => {
        if (!alive) return;
        setError("");
        setData(res);
        const em = res.execucao?.cotaEsgotadaEm;
        setCotaRecente(Boolean(em) && Date.now() - new Date(em).getTime() < DAY);
      })
      .catch((err) => alive && setError(errorText(err) || "Não foi possível carregar a lista."));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const reload = () => setAttempt((n) => n + 1);
  const retry = () => {
    setError("");
    reload();
  };

  const mark = async (post) => {
    if (busyId) return;
    setBusyId(post._id);
    try {
      await SearchConsoleService.marcar(post._id, true);
      showToast("Post marcado como conferido");
      reload();
    } catch (err) {
      showToast(errorText(err) || "Não foi possível marcar o post", "error");
    } finally {
      setBusyId(null);
    }
  };

  const runNow = async () => {
    if (running) return;
    setRunning(true);
    try {
      const r = await SearchConsoleService.conferirAgora();
      if (r.cotaEsgotada) showToast("Cota da API esgotada: o lote parou. Tente de novo mais tarde.", "error");
      else showToast(`Lote concluído: ${r.checked} URL(s) checadas, ${r.indexed} indexada(s). Restam ${r.restantes}.`);
      reload();
    } catch (err) {
      showToast(errorText(err) || "Não foi possível rodar o lote", "error");
    } finally {
      setRunning(false);
    }
  };

  const posts = data?.posts || [];
  const exec = data?.execucao;

  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />
      <main className="admin-content max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <SearchCheck size={22} aria-hidden="true" /> Search Console <PageHelp page="searchConsole" />
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-300 mt-1 max-w-2xl">
              A indexação dos posts publicados é conferida sozinha todo dia pela inspeção de URL do{" "}
              <a href={SEARCH_CONSOLE_URL} target="_blank" rel="noopener noreferrer" className="underline">
                Search Console
              </a>
              , em lotes. Post indexado fica conferido; o botão manual continua valendo.
            </p>
            {exec?.ultimaExecucaoEm && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Última rodada: {formatDate(exec.ultimaExecucaoEm)}</p>
            )}
          </div>
          <button
            type="button"
            onClick={runNow}
            disabled={running || !exec?.configurado}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
          >
            <RefreshCw size={16} className={running ? "animate-spin" : ""} aria-hidden="true" />
            {running ? "Conferindo…" : "Conferir agora (próximo lote)"}
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/20 p-4 flex flex-wrap items-center gap-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
            <button type="button" onClick={retry} className="underline">
              Tentar de novo
            </button>
          </div>
        )}

        {exec && !exec.configurado && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-900 p-4 text-sm">
            A conta de serviço do Google ainda não está configurada: a conferência automática está desligada.
          </p>
        )}
        {cotaRecente && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-900 p-4 text-sm">
            A cota da API de Inspeção de URL esgotou em {formatDate(exec.cotaEsgotadaEm)}. O próximo lote continua de onde parou.
          </p>
        )}

        {!error && data === null && <p className="text-sm text-gray-500">Carregando…</p>}

        {!error && data && posts.length === 0 && (
          <p className="rounded-xl border p-6 text-sm text-gray-600 dark:text-gray-300">Nenhum post publicado ainda.</p>
        )}

        {data && data.naoIndexados7Dias?.length > 0 && (
          <section aria-labelledby="nao-indexados" className="space-y-3">
            <h2 id="nao-indexados" className="text-lg font-semibold">
              Não indexados há mais de 7 dias ({data.naoIndexados7Dias.length})
            </h2>
            <ul className="space-y-3">
              {data.naoIndexados7Dias.map((p) => (
                <li key={p._id} className="rounded-xl border bg-white dark:bg-gray-900 p-4 space-y-2">
                  <p className="font-medium break-words">{p.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Não indexado desde {formatDate(p.primeiraVezNaoIndexadoEm)} · /blog/{p.slug}
                  </p>
                  {p.sugestoes?.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium">Sugestões de link interno (só sugestão, nada é editado):</p>
                      <ul className="list-disc pl-5 text-sm">
                        {p.sugestoes.map((s) => (
                          <li key={s.origem.slug}>
                            No post <span className="font-medium">{s.origem.title}</span> (/blog/{s.origem.slug}), link com a âncora “{s.ancora}”
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500">Sem sugestão de link: nenhum outro post publicado combina com este tema.</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {posts.length > 0 && (
          <section aria-labelledby="todos" className="space-y-3">
            <h2 id="todos" className="text-lg font-semibold">
              Posts publicados ({posts.length})
            </h2>
            <div className="overflow-x-auto rounded-xl border bg-white dark:bg-gray-900">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="p-3">Post</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Última checagem</th>
                    <th className="p-3">Último rastreio</th>
                    <th className="p-3">Conferido</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {posts.map((post) => {
                    const sc = post.searchConsole || {};
                    const estado = estadoDe(post);
                    return (
                      <tr key={post._id} className="border-t align-top">
                        <td className="p-3 min-w-[14rem]">
                          <p className="font-medium break-words">{post.title}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">/blog/{post.slug}</p>
                          {sc.erro?.mensagem && (
                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">Erro na última tentativa: {sc.erro.mensagem}</p>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${estado.cls}`}>{estado.label}</span>
                          {sc.coverageState && <p className="text-xs text-gray-500 mt-1">{sc.coverageState}</p>}
                        </td>
                        <td className="p-3 whitespace-nowrap">{formatDate(sc.ultimaChecagemEm)}</td>
                        <td className="p-3 whitespace-nowrap">{formatDate(sc.lastCrawlTime)}</td>
                        <td className="p-3 whitespace-nowrap">
                          {post.searchConsoleConferidoEm
                            ? `${formatDate(post.searchConsoleConferidoEm)} · ${ORIGEM[sc.conferidoOrigem] || "Manual"}`
                            : "Pendente"}
                        </td>
                        <td className="p-3">
                          <div className="flex gap-2">
                            <a
                              href={`/blog/${post.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Abrir o post ${post.title}`}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800"
                            >
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                            {!post.searchConsoleConferidoEm && (
                              <button
                                type="button"
                                onClick={() => mark(post)}
                                disabled={busyId === post._id}
                                aria-label={`Marcar como conferido: ${post.title}`}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-60"
                              >
                                <Check size={14} aria-hidden="true" /> Marcar como conferido
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
