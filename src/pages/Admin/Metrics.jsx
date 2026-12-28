import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Info } from "lucide-react";
import Header from "../../components/Header";
import { Loading, Skeleton } from "../../components/Skeleton";
import SEO from "../../components/SEO";
import BarList from "../../components/BarList";
import ContentPerformance from "../../components/ContentPerformance";
import MonthlyBalance from "../../components/MonthlyBalance";
import FilterChips from "../../components/FilterChips";
import SortableTh from "../../components/SortableTh";
import useSortPreference from "../../hooks/useSortPreference";
import MetricsService from "../../services/metrics.service";
import { formatRate, shortUrl } from "../../utils/metrics";
import { SHARE_CHANNELS } from "../../utils/share";
import { UNSUB_REASON_LABELS } from "../../utils/subscriberReasons";

const PERIODS = [
  { value: "30", label: "30 dias" },
  { value: "90", label: "90 dias" },
  { value: "365", label: "12 meses" },
];

const LOCATION_LABELS = {
  home: "Página inicial (fim)",
  home_topo: "Página inicial (topo)",
  post: "Fim de um post",
  post_topo: "Topo de um post",
  post_meio: "Meio de um post",
  tema: "Página de tema",
  season: "Página de season",
  seasons: "Lista de seasons",
  suggestion: "Sugestão de tema",
  "sem registro": "Sem registro",
};

// "Desempenho por envio": ordena pelo cabeçalho; padrão = mais recente
const CAMPAIGN_SORTS = [
  { value: "recent" }, { value: "oldest" },
  { value: "subject" }, { value: "subject_desc" },
  { value: "delivered" }, { value: "delivered_low" },
  { value: "open" }, { value: "open_low" },
  { value: "click" }, { value: "click_low" },
  { value: "unsub" }, { value: "unsub_low" },
];
const bySubject = new Intl.Collator("pt", { sensitivity: "base" });
const when = (c) => new Date(c.startedAt || 0).getTime();
const num = (field) => (c) => c[field] ?? -1; // sem taxa (null) fica no fim do "maior primeiro"
const high = (get) => (a, b) => get(b) - get(a) || when(b) - when(a);
const low = (get) => (a, b) => get(a) - get(b) || when(b) - when(a);
const CAMPAIGN_SORTERS = {
  recent: (a, b) => when(b) - when(a),
  oldest: (a, b) => when(a) - when(b),
  subject: (a, b) => bySubject.compare(a.subject || "", b.subject || ""),
  subject_desc: (a, b) => bySubject.compare(b.subject || "", a.subject || ""),
  delivered: high(num("delivered")),
  delivered_low: low(num("delivered")),
  open: high(num("openRate")),
  open_low: low(num("openRate")),
  click: high(num("clickRate")),
  click_low: low(num("clickRate")),
  unsub: high(num("unsubscribed")),
  unsub_low: low(num("unsubscribed")),
};

function Tile({ label, value, detail }) {
  return (
    <div className="rounded-xl border bg-white dark:bg-gray-900 p-5">
      <p className="text-sm text-gray-500 dark:text-gray-300">{label}</p>
      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-1">{value}</p>
      {detail && <p className="text-xs text-gray-500 dark:text-gray-300 mt-1">{detail}</p>}
    </div>
  );
}

// Mesmo desenho da tela carregada: 4 indicadores + gráfico semanal + barras
function MetricsSkeleton() {
  return (
    <Loading label="Carregando métricas" className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-3">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4">
          <Skeleton className="h-4 w-1/2" />
          <div className="flex items-end gap-2 h-32">
            {[40, 65, 30, 80, 55, 70, 45, 90].map((h, i) => (
              <Skeleton key={i} className="flex-1" rounded="rounded-t" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4">
          <Skeleton className="h-4 w-2/3" />
          {["w-full", "w-3/4", "w-1/2", "w-1/3"].map((w, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className={`h-2 ${w}`} rounded="rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </Loading>
  );
}

function Card({ title, subtitle, children, className = "" }) {
  return (
    <section className={`rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4 ${className}`}>
      <div>
        <h2 className="font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
        {subtitle && <p className="text-xs text-gray-500 dark:text-gray-300 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

// Novos assinantes por semana: uma série, valor no hover e na tabela abaixo
function WeeklyBars({ weekly }) {
  if (!weekly.length) return <p className="text-sm text-gray-400">Sem inscrições no período.</p>;
  const max = Math.max(...weekly.map((w) => w.new), 1);
  const label = (w) => new Date(w.week).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

  return (
    <div>
      {/* Linha de referência no topo: dá escala ao gráfico sem eixo completo */}
      <div className="relative">
        <span className="absolute -top-2 left-0 text-[10px] text-gray-400 tabular-nums bg-white dark:bg-gray-900 pr-1">{max}</span>
        <div className="border-t border-dashed border-gray-200 dark:border-gray-700" />
      </div>
      <div className="flex items-end gap-1 h-32 border-b border-gray-200 dark:border-gray-700" role="img" aria-label="Novos assinantes por semana">
        {weekly.map((w) => (
          <div key={w.week} className="group relative flex-1 h-full flex flex-col items-center justify-end">
            {/* Valor em cima da barra (some quando há semanas demais para caber) */}
            {w.new > 0 && weekly.length <= 16 && (
              <span className="text-[10px] leading-3 mb-0.5 text-gray-600 dark:text-gray-300 tabular-nums">{w.new}</span>
            )}
            <div
              className="w-full max-w-8 rounded-t bg-blue-600 dark:bg-blue-500 group-hover:bg-blue-700 dark:group-hover:bg-blue-400 transition-colors"
              style={{ height: `${Math.max((w.new / max) * 85, w.new ? 4 : 0)}%` }}
            />
            <div className="pointer-events-none absolute bottom-full mb-1 hidden group-hover:block whitespace-nowrap rounded-md bg-gray-900 text-white text-xs px-2 py-1 shadow-sm z-10">
              Semana de {label(w)}: {w.new} novo(s)
              {w.unsubscribed > 0 && `, ${w.unsubscribed} saída(s)`}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-1 mt-1">
        {weekly.map((w, i) => (
          <span key={w.week} className="flex-1 text-center text-[10px] text-gray-400 tabular-nums">
            {i === 0 || i === weekly.length - 1 || weekly.length <= 8 ? label(w) : ""}
          </span>
        ))}
      </div>
      <details className="mt-2 text-xs text-gray-500 dark:text-gray-300">
        <summary className="cursor-pointer">Ver em tabela</summary>
        <table className="mt-2 w-full">
          <thead>
            <tr className="text-left"><th className="py-1">Semana</th><th>Novos</th><th>Saídas</th></tr>
          </thead>
          <tbody>
            {weekly.map((w) => (
              <tr key={w.week} className="border-t border-gray-100 dark:border-gray-800">
                <td className="py-1">{label(w)}</td><td>{w.new}</td><td>{w.unsubscribed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

// Favoritos, compartilhamentos e comentários dos leitores no período
function Engagement({ data }) {
  const channelItems = (list) =>
    list.map((c) => ({ key: c.channel, label: SHARE_CHANNELS[c.channel] || c.channel, value: c.count }));
  const netFavorites = data.totals.favorites - data.totals.unfavorites;

  return (
    <>
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Engajamento nos posts</h2>
        <p className="text-xs text-gray-500 dark:text-gray-300">
          Contagem anônima a partir desta versão do blog: favoritos ficam no navegador do leitor e só o +1/-1 chega aqui.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile
          label="Favoritados"
          value={data.totals.favorites.toLocaleString("pt-BR")}
          detail={`${data.totals.unfavorites} removido(s) · saldo ${netFavorites > 0 ? "+" : ""}${netFavorites}`}
        />
        <Tile label="Compartilhamentos" value={data.totals.shares.toLocaleString("pt-BR")} detail="Cliques nos botões de compartilhar" />
        <Tile
          label="Visitas por compartilhamento"
          value={data.totals.shareVisits.toLocaleString("pt-BR")}
          detail={data.totals.shares > 0 ? `${(data.totals.shareVisits / data.totals.shares).toFixed(1)} visita(s) por compartilhamento` : "Quem abriu um link compartilhado"}
        />
        <Tile
          label="Comentários"
          value={data.comments.total.toLocaleString("pt-BR")}
          detail={
            <>
              {data.comments.approved} aprovado(s) ·{" "}
              <Link to="/admin/comments" className="underline">{data.comments.pending} pendente(s)</Link>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Compartilhado por canal" subtitle="Botão usado no post">
          <BarList items={channelItems(data.sharesByChannel)} empty="Nenhum compartilhamento no período." />
        </Card>
        <Card title="Visitas por canal" subtitle="Quem chegou por um link compartilhado (utm_medium=social/email; links antigos com utm_medium=share também contam)">
          <BarList items={channelItems(data.visitsByChannel)} empty="Nenhuma visita por compartilhamento no período." />
        </Card>
        <Card title="Posts com mais engajamento" subtitle="Favoritos + compartilhamentos + visitas por compartilhamento">
          <BarList
            showDetail
            items={data.posts
              .filter((p) => p.favorites + p.shares + p.shareVisits > 0)
              .slice(0, 8)
              .map((p) => ({
                key: String(p.id),
                label: p.title,
                value: p.favorites + p.shares + p.shareVisits,
                href: `/blog/${p.slug}`,
                detail: `${p.favorites} favorito(s) · ${p.shares} compartilhamento(s) · ${p.shareVisits} visita(s) · ${p.comments} comentário(s)`,
              }))}
            empty="Nenhum engajamento no período."
          />
        </Card>
      </div>
    </>
  );
}

// Timeout do axios vem como ECONNABORTED/ETIMEDOUT, sem resposta do servidor
const failureMessage = (err) =>
  err?.code === "ECONNABORTED" || err?.code === "ETIMEDOUT"
    ? "As métricas demoraram demais para responder."
    : "Não foi possível carregar as métricas.";

export default function Metrics() {
  const [days, setDays] = useState("30");
  const [data, setData] = useState(null);
  const [engagement, setEngagement] = useState(null);
  const [error, setError] = useState(null);
  const [engagementError, setEngagementError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [campaignSort, setCampaignSort] = useSortPreference("admin-metrics-campaigns-sort", CAMPAIGN_SORTS, "recent");

  useEffect(() => {
    let active = true;
    MetricsService.overview(Number(days))
      .then((d) => active && (setData(d), setError(null)))
      .catch((err) => active && setError(failureMessage(err)));
    MetricsService.engagement(Number(days))
      .then((d) => active && (setEngagement(d), setEngagementError(false)))
      .catch(() => active && (setEngagement(null), setEngagementError(true)));
    return () => {
      active = false;
    };
  }, [days, attempt]);

  const retry = () => {
    setError(null);
    setEngagementError(false);
    setAttempt((n) => n + 1);
  };

  const signed = (n) => (n > 0 ? `+${n}` : String(n));

  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />
      <main className="admin-content max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Métricas</h1>
            <p className="text-sm text-gray-500 dark:text-gray-300">Assinantes, emails e o engajamento dos leitores com os posts.{" "}
              <Link to="/admin/desempenho" className="underline">Ver desempenho no Google</Link>.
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

        {!data && !error && <MetricsSkeleton />}

        {data && (
          <>
            {/* AUDIÊNCIA */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Tile label="Assinantes ativos" value={data.audience.active.toLocaleString("pt-BR")} detail={`${data.audience.members} membro(s)`} />
              <Tile
                label="Novos no período"
                value={data.audience.newSubscribers.toLocaleString("pt-BR")}
                detail={`Saldo ${signed(data.audience.netGrowth)} (${formatRate(data.audience.growthRate)})`}
              />
              <Tile
                label="Cancelamentos"
                value={data.audience.unsubscribed.toLocaleString("pt-BR")}
                detail={`${formatRate(data.audience.churnRate)} da base`}
              />
              <Tile
                label="Abertura média"
                value={formatRate(data.email.openRate)}
                detail={`Clique ${formatRate(data.email.clickRate)} · ${data.email.campaigns} envio(s)`}
              />
            </div>

            <Card title="Saldo mensal da newsletter" subtitle="Entradas menos saídas, mês a mês, nos últimos 12 meses (não muda com o período acima)">
              <MonthlyBalance />
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card title="Novos assinantes por semana">
                <WeeklyBars weekly={data.audience.weekly} />
              </Card>

              <Card title="De onde vêm os novos assinantes" subtitle="Canal da visita em que a pessoa se inscreveu">
                <BarList items={data.sources.byChannel.map((c) => ({ key: c.key, label: c.key, value: c.count }))} />
                {data.sources.byChannel.some((c) => c.key === "Sem registro") && (
                  <p className="text-xs text-gray-500 dark:text-gray-300">
                    "Sem registro" = inscrições anteriores à captura de origem.
                  </p>
                )}
              </Card>

              <Card title="Posts que mais geram assinantes" subtitle="Inscrições feitas dentro do post · barra = fatia do total de inscrições em posts">
                <BarList
                  scale="total"
                  showDetail
                  formatValue={(v) => `${v.toLocaleString("pt-BR")} inscriç${v === 1 ? "ão" : "ões"}`}
                  items={data.sources.byPost.map((p) => ({
                    key: p.slug,
                    label: p.title,
                    value: p.signups,
                    href: `/blog/${p.slug}`,
                    detail:
                      p.conversionRate !== null
                        ? `Conversão ${formatRate(p.conversionRate, 2)} · ${p.views.toLocaleString("pt-BR")} visualizações`
                        : "Sem visualizações registradas",
                  }))}
                  empty="Nenhuma inscrição dentro de posts no período."
                />
              </Card>

              <Card title="Onde a pessoa se inscreveu">
                <BarList
                  items={data.sources.byLocation.map((l) => ({
                    key: l.key,
                    label: LOCATION_LABELS[l.key] || l.key,
                    value: l.count,
                  }))}
                />
                {data.sources.byUtmCampaign.length > 0 && (
                  <>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 pt-2">Campanhas (utm_campaign)</p>
                    <BarList items={data.sources.byUtmCampaign.map((c) => ({ key: c.key, label: c.key, value: c.count }))} />
                  </>
                )}
              </Card>

              <Card title="Origem / meio da visita (UTM)" subtitle="utm_source / utm_medium de quem se inscreveu, como no GA4">
                <BarList
                  items={(data.sources.byUtmSourceMedium || []).map((c) => ({ key: c.key, label: c.key, value: c.count }))}
                  empty="Nenhuma inscrição com UTM no período."
                />
              </Card>

              <Card title="Por que saíram" subtitle="Cancelamentos no período, pelo caminho de saída">
                <BarList
                  items={Object.entries(data.audience.unsubscribedByReason || {})
                    .filter(([, n]) => n > 0)
                    .map(([key, n]) => ({ key, label: UNSUB_REASON_LABELS[key] || key, value: n }))}
                  empty="Nenhum cancelamento no período."
                />
                {data.audience.unsubscribedByReason?.["sem-registro"] > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-300">"Sem registro" = cancelamentos anteriores à gravação do motivo (07/12/2026).</p>
                )}
              </Card>
            </div>

            {/* EMAIL */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Tile label="Emails entregues" value={data.email.delivered.toLocaleString("pt-BR")} detail={`${data.email.campaigns} envio(s) com rastreio`} />
              <Tile label="Abertura" value={formatRate(data.email.openRate)} detail={`${data.email.opened} abertura(s) únicas`} />
              <Tile label="Clique" value={formatRate(data.email.clickRate)} detail={`CTOR ${formatRate(data.email.clickToOpenRate)}`} />
              <Tile label="Cancelamento por email" value={formatRate(data.email.unsubscribeRate, 2)} detail={`${data.email.unsubscribed} saída(s) pelo link`} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card title="Desempenho por envio" className="lg:col-span-2">
                {data.email.perCampaign.length === 0 ? (
                  <p className="flex items-start gap-2 text-sm text-gray-500 dark:text-gray-300">
                    <Info size={16} className="shrink-0 mt-0.5" />
                    Nenhum envio com rastreio no período. As taxas começam a aparecer a partir do próximo envio.
                  </p>
                ) : (
                  <div className="overflow-x-auto -mx-5">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                          <SortableTh label="Envio" asc="oldest" desc="recent" sort={campaignSort} onSort={setCampaignSort} className="px-5 py-2" title="Data do envio" />
                          <SortableTh label="Entregues" asc="delivered_low" desc="delivered" sort={campaignSort} onSort={setCampaignSort} align="right" className="px-3 py-2" />
                          <SortableTh label="Abertura" asc="open_low" desc="open" sort={campaignSort} onSort={setCampaignSort} align="right" className="px-3 py-2" title="Taxa de abertura" />
                          <SortableTh label="Clique" asc="click_low" desc="click" sort={campaignSort} onSort={setCampaignSort} align="right" className="px-3 py-2" title="Taxa de clique" />
                          <SortableTh label="Saídas" asc="unsub_low" desc="unsub" sort={campaignSort} onSort={setCampaignSort} align="right" className="px-5 py-2" title="Descadastros pelo link do email" />
                        </tr>
                      </thead>
                      <tbody>
                        {[...data.email.perCampaign].sort(CAMPAIGN_SORTERS[campaignSort] || CAMPAIGN_SORTERS.recent).map((c) => (
                          <tr key={c._id} className="border-t border-gray-100 dark:border-gray-800">
                            <td className="px-5 py-2">
                              <Link to={`/admin/campaigns/${c._id}`} className="text-gray-900 dark:text-gray-100 hover:underline">
                                {c.subject}
                              </Link>
                              <p className="text-xs text-gray-500 dark:text-gray-300">
                                {new Date(c.startedAt).toLocaleDateString("pt-BR")}
                                {c.kind === "post-notification" && " · aviso de post"}
                              </p>
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">{c.delivered}</td>
                            <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatRate(c.openRate)}</td>
                            <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatRate(c.clickRate)}</td>
                            <td className="px-5 py-2 text-right tabular-nums">{c.unsubscribed}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              <Card title="Links mais clicados" subtitle="Pessoas únicas, todos os envios do período">
                <BarList
                  items={data.email.topLinks.map((l) => ({
                    key: l.url,
                    label: shortUrl(l.url),
                    value: l.uniqueClicks,
                    href: l.url,
                    detail: `${l.clicks} clique(s) no total`,
                  }))}
                  empty="Nenhum clique no período."
                />
              </Card>
            </div>

            <ContentPerformance />

            {engagement && <Engagement data={engagement} />}
            {!engagement && engagementError && (
              <div role="alert" className="flex items-center gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm">
                <AlertCircle size={16} className="shrink-0" /> <span className="flex-1">Não foi possível carregar o engajamento dos leitores.</span>
                <button type="button" onClick={retry} className="shrink-0 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 font-medium hover:bg-amber-100 dark:hover:bg-amber-900/40">
                  Tentar de novo
                </button>
              </div>
            )}

            <p className="text-xs text-gray-500 dark:text-gray-300">
              Abertura depende de imagens carregadas (Apple Mail pode marcar sozinho; quem bloqueia imagens só conta
              ao clicar). Acessos de robôs e antivírus de email ficam fora das taxas. Visitas ao blog vindas dos
              emails e do LinkedIn aparecem no GA4 pelas UTMs (newsletter / email e linkedin / social).
            </p>
          </>
        )}
      </main>
    </>
  );
}
