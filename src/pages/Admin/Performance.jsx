import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Info } from "lucide-react";
import Header from "../../components/Header";
import { Loading, Skeleton } from "../../components/Skeleton";
import SEO from "../../components/SEO";
import FilterChips from "../../components/FilterChips";
import SortableTh from "../../components/SortableTh";
import useSortPreference from "../../hooks/useSortPreference";
import PerformanceService from "../../services/performance.service";
import { formatDuration, variation } from "../../utils/performance";

const PERIODS = [
  { value: "30", label: "30 dias" },
  { value: "90", label: "90 dias" },
  { value: "365", label: "12 meses" },
];

const int = (n) => (n || 0).toLocaleString("pt-BR");
const decimal = (n) => (n || 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const percent = (rate) => `${((rate || 0) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
// Posição média no Google: 0 = sem impressões
const position = (n) => (n ? decimal(n) : "—");

const avgSeconds = (t) => (t.users ? t.engagementSeconds / t.users : 0);

const TONES = {
  up: "text-green-700 dark:text-green-400",
  down: "text-red-700 dark:text-red-400",
  flat: "text-gray-600 dark:text-gray-300",
};

function Tile({ label, value, current, previous, format }) {
  const v = variation(current, previous);
  return (
    <div className="rounded-xl border bg-white dark:bg-gray-900 p-5">
      <p className="text-sm text-gray-500 dark:text-gray-300">{label}</p>
      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-1">{value}</p>
      <p className={`text-xs mt-1 ${TONES[v.tone]}`}>
        {v.arrow && <span aria-hidden="true">{v.arrow} </span>}
        {v.text}
        {previous > 0 && <span className="text-gray-500 dark:text-gray-300"> ({format(previous)})</span>}
      </p>
    </div>
  );
}

function Card({ title, subtitle, children }) {
  return (
    <section className="rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4">
      <div>
        <h2 className="font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
        {subtitle && <p className="text-xs text-gray-500 dark:text-gray-300 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function PerformanceSkeleton() {
  return (
    <Loading label="Carregando desempenho" className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-3">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-3">
        <Skeleton className="h-4 w-1/3" />
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
      </div>
    </Loading>
  );
}

// Ordem das tabelas: "campo" (maior primeiro) e "campo_low" (menor primeiro)
const collator = new Intl.Collator("pt", { sensitivity: "base" });
function sorters(textField) {
  const text = (a, b) => collator.compare(a[textField] || "", b[textField] || "");
  const out = { name: text, name_desc: (a, b) => text(b, a) };
  for (const f of ["posts", "views", "clicks", "impressions", "position", "leituras", "favoritos"]) {
    out[f] = (a, b) => (b[f] || 0) - (a[f] || 0) || text(a, b);
    out[`${f}_low`] = (a, b) => (a[f] || 0) - (b[f] || 0) || text(a, b);
  }
  return out;
}
const CATEGORY_SORTERS = sorters("label");
const POST_SORTERS = sorters("title");
const sortOptions = (s) => Object.keys(s).map((value) => ({ value }));

const head = "px-3 py-2 text-xs text-gray-500 dark:text-gray-300";
const cell = "px-3 py-2 text-right tabular-nums";

function Columns({ sort, onSort, nameLabel, withPosts, withImpressions }) {
  const th = (label, key, title) => (
    <SortableTh label={label} asc={`${key}_low`} desc={key} sort={sort} onSort={onSort} align="right" className={head} title={title} />
  );
  return (
    <tr className="border-b border-gray-100 dark:border-gray-800">
      <SortableTh label={nameLabel} asc="name" desc="name_desc" first="asc" sort={sort} onSort={onSort} className={`${head} px-5`} />
      {withPosts && th("Posts", "posts")}
      {th("Visualizações", "views", "Visualizações de página no GA4")}
      {th("Cliques", "clicks", "Cliques vindos do Google")}
      {withImpressions && th("Impressões", "impressions", "Vezes que apareceu no Google")}
      {withImpressions && th("Posição", "position", "Posição média no Google (menor é melhor)")}
      {th("Leituras", "leituras", "Leituras registradas pelo próprio blog")}
      {th("Favoritos", "favoritos")}
    </tr>
  );
}

function CategoryTable({ rows }) {
  const [sort, setSort] = useSortPreference("admin-performance-category-sort", sortOptions(CATEGORY_SORTERS), "views");
  const sorted = [...rows].sort(CATEGORY_SORTERS[sort] || CATEGORY_SORTERS.views);
  return (
    <div className="overflow-x-auto -mx-5">
      <table className="w-full text-sm" aria-label="Desempenho por categoria">
        <thead><Columns sort={sort} onSort={setSort} nameLabel="Categoria" withPosts /></thead>
        <tbody>
          {sorted.map((c) => (
            <tr key={c.category} className="border-t border-gray-100 dark:border-gray-800">
              <td className="px-5 py-2 text-gray-900 dark:text-gray-100">{c.label}</td>
              <td className={cell}>{int(c.posts)}</td>
              <td className={`${cell} font-semibold`}>{int(c.views)}</td>
              <td className={cell}>{int(c.clicks)}</td>
              <td className={cell}>{int(c.leituras)}</td>
              <td className={cell}>{int(c.favoritos)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PostTable({ rows, categoryLabels }) {
  const [sort, setSort] = useSortPreference("admin-performance-post-sort", sortOptions(POST_SORTERS), "views");
  const sorted = [...rows].sort(POST_SORTERS[sort] || POST_SORTERS.views);
  if (!rows.length) return <p className="text-sm text-gray-500 dark:text-gray-300">Nenhum post publicado.</p>;
  return (
    <div className="overflow-x-auto -mx-5">
      <table className="w-full text-sm" aria-label="Desempenho por post">
        <thead><Columns sort={sort} onSort={setSort} nameLabel="Post" withImpressions /></thead>
        <tbody>
          {sorted.map((p) => (
            <tr key={p._id} className="border-t border-gray-100 dark:border-gray-800">
              <td className="px-5 py-2 min-w-[14rem]">
                <Link to={`/admin/posts/${p._id}`} className="text-gray-900 dark:text-gray-100 hover:underline" title="Editar post">
                  {p.title}
                  <span className="sr-only"> (editar)</span>
                </Link>
                <p className="text-xs text-gray-500 dark:text-gray-300">{categoryLabels[p.category] || p.category}</p>
              </td>
              <td className={`${cell} font-semibold`}>{int(p.views)}</td>
              <td className={cell}>{int(p.clicks)}</td>
              <td className={cell}>{int(p.impressions)}</td>
              <td className={cell}>{position(p.position)}</td>
              <td className={cell}>{int(p.leituras)}</td>
              <td className={cell}>{int(p.favoritos)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NotCollected() {
  return (
    <section role="status" className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-5 text-sm text-blue-900 dark:text-blue-100 space-y-3">
      <p className="flex items-center gap-2 font-semibold">
        <Info size={16} className="shrink-0" /> A coleta do Google ainda não está ligada
      </p>
      <p>
        Ainda não chegou nenhum dado do Google Analytics (GA4) nem do Search Console. Para ligar, falta configurar na
        Vercel do backend a conta de serviço do Google (<code>GOOGLE_SERVICE_ACCOUNT_JSON</code>), o ID da propriedade
        do GA4 (<code>GA4_PROPERTY_ID</code>) e o site do Search Console (<code>GSC_SITE_URL</code>), e dar à conta de
        serviço acesso de leitura nos dois. O passo a passo está em <code>docs/OPERACAO.md</code> do backend, seção
        "Desempenho (Google)". A coleta roda uma vez por dia; depois da primeira, os números aparecem aqui.
      </p>
      <p>As leituras e favoritos do próprio blog já aparecem nas tabelas abaixo.</p>
    </section>
  );
}

const failureMessage = (err) =>
  err?.code === "ECONNABORTED" || err?.code === "ETIMEDOUT"
    ? "O desempenho demorou demais para responder."
    : "Não foi possível carregar o desempenho.";

export default function Performance() {
  const [days, setDays] = useState("30");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    PerformanceService.overview(Number(days))
      .then((d) => active && (setData(d), setError(null)))
      .catch((err) => active && setError(failureMessage(err)));
    return () => {
      active = false;
    };
  }, [days, attempt]);

  const retry = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };

  const cur = data?.resumo.atual;
  const prev = data?.resumo.anterior;
  const categoryLabels = data ? Object.fromEntries(data.porCategoria.map((c) => [c.category, c.label])) : {};

  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />
      <main className="admin-content max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Desempenho</h1>
            <p className="text-sm text-gray-500 dark:text-gray-300">
              Visitas e buscas do Google (GA4 e Search Console) junto com as leituras do blog, por categoria e por post.{" "}
              <Link to="/admin/metrics" className="underline">Voltar para Métricas</Link>.
            </p>
          </div>
          <FilterChips options={PERIODS} selected={days} onChange={setDays} multiSelect={false} showAll={false} />
        </div>

        {error && (
          <div role="alert" className="flex items-center gap-3 p-4 rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
            <AlertCircle size={16} className="shrink-0" /> <span className="flex-1">{error}</span>
            <button type="button" onClick={retry} className="shrink-0 px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-700 font-medium hover:bg-red-100 dark:hover:bg-red-900/40">
              Tentar de novo
            </button>
          </div>
        )}

        {!data && !error && <PerformanceSkeleton />}

        {data && (
          <>
            {!data.ultimaColeta && <NotCollected />}

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <Tile label="Visitantes" value={int(cur.users)} current={cur.users} previous={prev.users} format={int} />
              <Tile label="Visualizações" value={int(cur.views)} current={cur.views} previous={prev.views} format={int} />
              <Tile
                label="Tempo médio"
                value={formatDuration(avgSeconds(cur))}
                current={avgSeconds(cur)}
                previous={avgSeconds(prev)}
                format={formatDuration}
              />
              <Tile label="Assinaturas" value={int(cur.leads)} current={cur.leads} previous={prev.leads} format={int} />
              <Tile label="Cliques do Google" value={int(cur.clicks)} current={cur.clicks} previous={prev.clicks} format={int} />
            </div>

            {data.ultimaColeta && (
              <p className="text-xs text-gray-500 dark:text-gray-300">
                Última coleta do Google: {new Date(data.ultimaColeta).toLocaleString("pt-BR")}. O Google revisa os números dos
                últimos dias, então o período mais recente pode mudar. Taxa de cliques no Google: {percent(cur.ctr)}.
              </p>
            )}

            <Card title="Por categoria" subtitle="Soma dos posts publicados da categoria">
              <CategoryTable rows={data.porCategoria} />
            </Card>

            <Card title="Por post" subtitle="Posts publicados · clique no título para editar">
              <PostTable rows={data.porPost} categoryLabels={categoryLabels} />
            </Card>
          </>
        )}
      </main>
    </>
  );
}
