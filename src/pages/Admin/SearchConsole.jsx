import { useEffect, useState } from "react";
import { AlertCircle, Check, ExternalLink, SearchCheck } from "lucide-react";
import Header from "../../components/Header";
import PageHelp from "../../components/Admin/PageHelp";
import SEO from "../../components/SEO";
import SearchConsoleService from "../../services/searchConsole.service";
import { errorText } from "../../utils/apiError";
import { useToast } from "../../hooks/useToast";

const SEARCH_CONSOLE_URL = "https://search.google.com/search-console";
const formatDate = (value) => (value ? new Date(value).toLocaleDateString("pt-BR") : "sem data");

export default function SearchConsole() {
  const showToast = useToast();
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    SearchConsoleService.pendentes()
      .then((data) => alive && (setError(""), setPosts(data.posts || [])))
      .catch((err) => alive && setError(errorText(err) || "Não foi possível carregar a lista."));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const retry = () => {
    setError("");
    setAttempt((n) => n + 1);
  };

  const mark = async (post) => {
    if (busyId) return;
    setBusyId(post._id);
    try {
      await SearchConsoleService.marcar(post._id, true);
      setPosts((list) => list.filter((p) => p._id !== post._id));
      showToast("Post marcado como conferido");
    } catch (err) {
      showToast(errorText(err) || "Não foi possível marcar o post", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />
      <main className="admin-content max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <SearchCheck size={22} aria-hidden="true" /> Search Console <PageHelp page="searchConsole" />
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-1 max-w-2xl">
            Posts publicados que você ainda não conferiu no{" "}
            <a href={SEARCH_CONSOLE_URL} target="_blank" rel="noopener noreferrer" className="underline">
              Search Console
            </a>
            . Abra a inspeção de URL, confira se o post está indexado e marque aqui.
          </p>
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

        {!error && posts === null && <p className="text-sm text-gray-500">Carregando…</p>}

        {!error && posts && posts.length === 0 && (
          <p className="rounded-xl border p-6 text-sm text-gray-600 dark:text-gray-300">Tudo conferido: nenhum post publicado está pendente.</p>
        )}

        {posts && posts.length > 0 && (
          <>
            <p className="text-sm font-medium" aria-live="polite">
              {posts.length} {posts.length === 1 ? "post pendente" : "posts pendentes"}
            </p>
            <ul className="space-y-3">
              {posts.map((post) => (
                <li key={post._id} className="rounded-xl border bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium break-words">{post.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Publicado em {formatDate(post.publishedAt)} · /blog/{post.slug}
                    </p>
                  </div>
                  <a
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Abrir o post ${post.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <ExternalLink size={16} aria-hidden="true" /> Abrir
                  </a>
                  <button
                    type="button"
                    onClick={() => mark(post)}
                    disabled={busyId === post._id}
                    aria-label={`Marcar como conferido: ${post.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Check size={16} aria-hidden="true" /> Marcar como conferido
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
