import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, Info, Pencil, RefreshCw } from "lucide-react";
import Header from "../../components/Header";
import { Loading, Skeleton } from "../../components/Skeleton";
import SEO from "../../components/SEO";
import FilterChips from "../../components/FilterChips";
import SortableTh from "../../components/SortableTh";
import useSortPreference from "../../hooks/useSortPreference";
import PerformanceService from "../../services/performance.service";
import { formatCls, formatDuration, formatMs, refreshMessage, variation } from "../../utils/performance";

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

// Taxa do funil: null quando a etapa anterior é 0 (não existe porcentagem)
const rate = (r) => (r === null || r === undefined ? "—" : percent(r));
// "2026-11-02" -> "02/11/2026" (sem passar por Date, para o fuso não mudar o dia)
const day = (iso) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");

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

// Seção do Google ainda sem dado: sem configuração ou antes da primeira coleta
function GoogleEmpty({ configured }) {
  return (
    <p role="status" className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
      <Info size={16} className="shrink-0 mt-0.5" />
      {configured
        ? "Primeira coleta pendente: a coleta do Google roda uma vez por dia e os números aparecem aqui depois dela."
        : "Google ainda não configurado: falta ligar a coleta do GA4 e do Search Console no backend (veja o aviso acima)."}
    </p>
  );
}

// Busca de uma seção: o resultado guarda a chave do pedido; enquanto a chave atual não
// tiver resposta, a seção está carregando (sem setState síncrono dentro do efeito)
function useSectionData(load, deps) {
  const key = deps.join("|");
  const [result, setResult] = useState({ key: null, data: null, error: false });

  useEffect(() => {
    let active = true;
    load()
      .then((data) => active && setResult({ key, data, error: false }))
      .catch(() => active && setResult({ key, data: null, error: true }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave resume as dependências
  }, [key]);

  return result.key === key ? result : { data: null, error: false };
}

function SectionError({ children }) {
  return (
    <p role="alert" className="flex items-center gap-2 text-sm text-red-700 dark:text-red-400">
      <AlertCircle size={16} className="shrink-0" /> {children}
    </p>
  );
}

function SectionSkeleton({ label }) {
  return (
    <Loading label={label} className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
    </Loading>
  );
}

// "Quase lá no Google": buscas em que o post já aparece na 1ª ou 2ª página, mas fora do topo
function QuaseLa({ attempt }) {
  const { data, error } = useSectionData(() => PerformanceService.quaseLa(), [attempt]);

  const l = data?.limiares;
  const subtitle = l
    ? `Buscas em que o post aparece entre as posições ${l.posicaoMin} e ${l.posicaoMax} do Google, com ${int(l.impressoesMin)} impressões ou mais` +
      (data.janela ? ` · ${day(data.janela.inicio)} a ${day(data.janela.fim)} (28 dias)` : " · últimos 28 dias")
    : "Buscas em que o post aparece perto do topo do Google · últimos 28 dias";

  let body;
  if (error) body = <SectionError>Não foi possível carregar as buscas do Google.</SectionError>;
  else if (!data) body = <SectionSkeleton label="Carregando buscas quase lá" />;
  else if (!data.configurado) body = <GoogleEmpty configured={false} />;
  else if (!data.ultimaColeta || !data.janela) body = <GoogleEmpty configured />;
  else if (!data.itens.length) body = <p className="text-sm text-gray-500 dark:text-gray-300">Nenhuma busca nessa faixa no momento.</p>;
  else
    body = (
      <div className="overflow-x-auto -mx-5">
        <table className="w-full text-sm" aria-label="Quase lá no Google">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <th className={`${head} px-5 text-left font-medium`}>Busca</th>
              <th className={`${head} text-left font-medium`}>Post</th>
              <th className={`${head} text-right font-medium`} title="Vezes que apareceu no Google">Impressões</th>
              <th className={`${head} text-right font-medium`}>Cliques</th>
              <th className={`${head} text-right font-medium`} title="Cliques ÷ impressões">CTR</th>
              <th className={`${head} text-right font-medium`} title="Posição média no Google (menor é melhor)">Posição</th>
              <th className={head}><span className="sr-only">Ação</span></th>
            </tr>
          </thead>
          <tbody>
            {data.itens.map((it) => (
              <tr key={`${it.query}|${it.pagePath}`} className="border-t border-gray-100 dark:border-gray-800">
                <td className="px-5 py-2 text-gray-900 dark:text-gray-100 min-w-[12rem]">{it.query}</td>
                <td className="px-3 py-2 text-gray-900 dark:text-gray-100 min-w-[12rem]">{it.post?.title || it.pagePath}</td>
                <td className={`${cell} font-semibold`}>{int(it.impressions)}</td>
                <td className={cell}>{int(it.clicks)}</td>
                <td className={cell}>{percent(it.ctr)}</td>
                <td className={cell}>{position(it.position)}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {it.post?._id && (
                    <Link
                      to={`/admin/posts/${it.post._id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <Pencil size={12} aria-hidden="true" /> Editar post
                      <span className="sr-only">: {it.post.title}</span>
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

  return (
    <Card title="Quase lá no Google" subtitle={subtitle}>
      {body}
    </Card>
  );
}

function FunnelStep({ label, value }) {
  return (
    <div className="flex-1 min-w-[8rem] rounded-lg border p-4">
      <p className="text-xs text-gray-500 dark:text-gray-300">{label}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-1">{int(value)}</p>
    </div>
  );
}

function FunnelRate({ value, label }) {
  return (
    <div className="flex sm:flex-col items-center justify-center gap-1 text-xs px-1" title={label}>
      <ArrowRight size={14} aria-hidden="true" className="rotate-90 sm:rotate-0 text-gray-500 dark:text-gray-300" />
      <span className="sr-only">{label}: </span>
      <span className="font-semibold tabular-nums text-gray-900 dark:text-gray-100">{rate(value)}</span>
    </div>
  );
}

// Diferença entre assinaturas pelo site no banco e "lead" no GA4, em uma linha
function differenceText(diff) {
  if (!diff) return "O banco e o GA4 contaram o mesmo número de assinaturas pelo site.";
  const n = Math.abs(diff);
  const s = n === 1 ? "assinatura" : "assinaturas";
  return diff > 0
    ? `O banco registrou ${int(n)} ${s} pelo site a mais que o GA4 (quem bloqueia o Google Analytics assina, mas não entra no funil).`
    : `O GA4 contou ${int(n)} ${s} a mais que o banco (por exemplo, e-mail que já estava cadastrado).`;
}

// Funil da newsletter: clique no CTA -> formulário iniciado -> assinatura, no período escolhido
function FunilNewsletter({ days, attempt }) {
  const { data, error } = useSectionData(() => PerformanceService.funilNewsletter(Number(days)), [days, attempt]);

  let body;
  if (error) body = <SectionError>Não foi possível carregar o funil da newsletter.</SectionError>;
  else if (!data) body = <SectionSkeleton label="Carregando funil da newsletter" />;
  else if (!data.configurado) body = <GoogleEmpty configured={false} />;
  else {
    const { etapas, taxas, assinantes } = data;
    body = (
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2" role="group" aria-label="Etapas do funil">
          <FunnelStep label="Cliques no convite" value={etapas.ctaClicks} />
          <FunnelRate value={taxas.cliqueParaFormulario} label="Clique para formulário" />
          <FunnelStep label="Formulários iniciados" value={etapas.formStarts} />
          <FunnelRate value={taxas.formularioParaLead} label="Formulário para assinatura" />
          <FunnelStep label="Assinaturas (GA4)" value={etapas.leads} />
        </div>
        <p className="text-sm text-gray-700 dark:text-gray-200">
          Do clique à assinatura: <strong className="tabular-nums">{rate(taxas.cliqueParaLead)}</strong>. Novos assinantes no
          período: <strong className="tabular-nums">{int(assinantes.novosPeloSite)}</strong> pelo site,{" "}
          <span className="tabular-nums">{int(assinantes.novosTotal)}</span> no total.
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-300">{differenceText(data.diferenca)}</p>
      </div>
    );
  }

  const period = data?.periodo ? ` · ${day(data.periodo.inicio)} a ${day(data.periodo.fim)}` : "";
  return (
    <Card title="Funil da newsletter" subtitle={`Do clique no convite à assinatura, pelo GA4${period}`}>
      {body}
    </Card>
  );
}

// Data e hora de uma medição (ISO com horário), no fuso de quem está vendo
const dateTime = (iso) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function Metric({ label, value, title }) {
  return (
    <div title={title}>
      <dt className="text-xs text-gray-500 dark:text-gray-300">{label}</dt>
      <dd className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">{value}</dd>
    </div>
  );
}

// Laboratório (PageSpeed, celular): nota 0–100, LCP, CLS e TBT, com a data da medição
function LabResult({ page, configured }) {
  const lab = page.laboratorio;
  const failed = page.ultimaTentativa && !page.ultimaTentativa.ok ? page.ultimaTentativa : null;
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-gray-700 dark:text-gray-200">Laboratório (PageSpeed, celular)</p>
      {!configured ? (
        <p className="text-sm text-gray-600 dark:text-gray-300">PageSpeed ainda não configurado.</p>
      ) : lab ? (
        <>
          <dl className="flex flex-wrap gap-x-5 gap-y-2">
            <Metric label="Nota" value={`${int(lab.nota)}/100`} title="Nota de desempenho do PageSpeed (0 a 100)" />
            <Metric label="LCP" value={formatMs(lab.lcpMs)} title="Maior conteúdo visível na tela" />
            <Metric label="CLS" value={formatCls(lab.cls)} title="Deslocamento do layout durante o carregamento" />
            <Metric label="TBT" value={formatMs(lab.tbtMs)} title="Tempo em que a página ficou travada" />
          </dl>
          <p className="text-xs text-gray-500 dark:text-gray-300">Medido em {dateTime(lab.medidoEm)}</p>
        </>
      ) : (
        <p className="text-sm text-gray-600 dark:text-gray-300">Aguardando a primeira medição.</p>
      )}
      {configured && page.proximaMedicao && (
        <p className="text-xs text-gray-500 dark:text-gray-300">Próxima medição: {day(page.proximaMedicao)}</p>
      )}
      {configured && failed && (
        <p className="flex items-start gap-1.5 text-xs text-red-700 dark:text-red-400">
          <AlertCircle size={14} className="shrink-0 mt-px" aria-hidden="true" />
          <span>
            Última tentativa falhou em {dateTime(failed.em)}
            {failed.erro ? `: ${failed.erro}` : ""}
          </span>
        </p>
      )}
    </div>
  );
}

// Campo (visitantes reais, GA4): média de 28 dias, sem cor de bom/ruim porque não é o p75 do Google
function FieldResult({ page, configured }) {
  const campo = page.campo;
  const avg = (m, format) => (m ? `${format(m.media)} (${int(m.amostras)} ${m.amostras === 1 ? "amostra" : "amostras"})` : "—");
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-gray-700 dark:text-gray-200">Visitantes (GA4)</p>
      {campo ? (
        <>
          <dl className="flex flex-wrap gap-x-5 gap-y-2">
            <Metric label="LCP" value={avg(campo.lcpMs, formatMs)} />
            <Metric label="INP" value={avg(campo.inpMs, formatMs)} title="Tempo de resposta a cliques e toques" />
            <Metric label="CLS" value={avg(campo.cls, formatCls)} />
          </dl>
          <p className="text-xs text-gray-500 dark:text-gray-300">
            Média de 28 dias dos visitantes (não é o p75 do Google)
            {campo.periodo ? ` · ${day(campo.periodo.inicio)} a ${day(campo.periodo.fim)}` : ""}
          </p>
        </>
      ) : (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {page.campoMotivo || (configured ? "Sem dados dos visitantes para esta página." : "GA4 ainda não configurado.")}
        </p>
      )}
    </div>
  );
}

// Saúde técnica: PageSpeed da home e dos posts, mais a média dos visitantes
function SaudeTecnica({ attempt }) {
  const { data, error } = useSectionData(() => PerformanceService.saudeTecnica(), [attempt]);

  let body;
  if (error) body = <SectionError>Não foi possível carregar a saúde técnica.</SectionError>;
  else if (!data) body = <SectionSkeleton label="Carregando saúde técnica" />;
  else if (!data.configurado && !data.campoConfigurado)
    body = (
      <p role="status" className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
        <Info size={16} className="shrink-0 mt-0.5" />
        PageSpeed ainda não configurado: falta a chave da API do PageSpeed no backend. Os dados dos visitantes dependem do GA4.
      </p>
    );
  else if (!data.paginas.length) body = <p className="text-sm text-gray-500 dark:text-gray-300">Nenhuma página para medir.</p>;
  else
    body = (
      <>
        {!data.configurado && (
          <p role="status" className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
            <Info size={16} className="shrink-0 mt-0.5" />
            PageSpeed ainda não configurado: falta a chave da API do PageSpeed no backend. Abaixo, só os dados dos visitantes.
          </p>
        )}
        <ul className="divide-y divide-gray-100 dark:divide-gray-800 -mx-5" aria-label="Saúde técnica por página">
          {data.paginas.map((p) => {
            const name = p.tipo === "home" ? "Home" : p.post?.title || p.pagePath;
            return (
              <li key={p.url} className="px-5 py-4 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-medium text-gray-900 dark:text-gray-100">{name}</h3>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-500 dark:text-gray-300 hover:underline break-all">
                    {p.pagePath}
                  </a>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <LabResult page={p} configured={data.configurado} />
                  <FieldResult page={p} configured={data.campoConfigurado} />
                </div>
              </li>
            );
          })}
        </ul>
      </>
    );

  const interval = data?.intervaloDias || 7;
  return (
    <Card
      title="Saúde técnica"
      subtitle={`PageSpeed no celular, medido a cada ${interval} dias, e a experiência real dos visitantes pelo GA4`}
    >
      {body}
    </Card>
  );
}

function RefreshButton({ onDone }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const run = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await PerformanceService.refresh();
      setMessage(refreshMessage(result));
      onDone();
    } catch (err) {
      setMessage(refreshMessage(null, err));
    } finally {
      setBusy(false);
    }
  };

  const toneClass = {
    ok: "text-green-700 dark:text-green-400",
    info: "text-gray-600 dark:text-gray-300",
    error: "text-red-700 dark:text-red-400",
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-60 disabled:cursor-wait"
      >
        <RefreshCw size={14} className={busy ? "animate-spin motion-reduce:animate-none" : ""} aria-hidden="true" />
        {busy ? "Atualizando…" : "Atualizar agora"}
      </button>
      <p role="status" aria-live="polite" className={`text-xs max-w-xs text-right ${message ? toneClass[message.tone] : ""}`}>
        {message?.text}
      </p>
    </div>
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
          <div className="flex flex-wrap items-start gap-3">
            <FilterChips options={PERIODS} selected={days} onChange={setDays} multiSelect={false} showAll={false} />
            <RefreshButton onDone={() => setAttempt((n) => n + 1)} />
          </div>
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

            <QuaseLa attempt={attempt} />

            <FunilNewsletter days={days} attempt={attempt} />

            <SaudeTecnica attempt={attempt} />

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
