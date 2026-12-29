import BlogLayout from "../../layouts/BlogLayout";
import authorPhoto from "../../assets/author-256.webp?no-inline";
import authorPhotoLarge from "../../assets/author.webp";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PostCard from "../../components/PostCard";
import PostCardSkeleton from "../../components/PostCardSkeleton";
import FilterChips from "../../components/FilterChips";
import FilterBar from "../../components/FilterBar";
import SEO from "../../components/SEO";
import { BlogSchema } from "../../components/StructuredData";
import { AUTHOR_NAME, PORTFOLIO_URL } from "../../seo/site";
import useSiteFaq from "../../hooks/useSiteFaq";
import PostFaq from "../../components/PostFaq";
import PostsService from "../../services/posts.service";
import SubscriberService from "../../services/subscriber.service";
import SeasonsService from "../../services/seasons.service";
import EmptyState from "../../components/EmptyState";
import Pagination from "../../components/Pagination";
import ViewToggle from "../../components/ViewToggle";
import useViewMode from "../../hooks/useViewMode";
import usePageSize from "../../hooks/usePageSize";
import PreDiagnosticoCard from "../../components/PreDiagnosticoCard";
import SubscribeForm from "../../components/SubscribeForm";
import InscricaoFimLista from "../../components/SubscribeForm/InscricaoFimLista";
import SeasonCard from "../../components/SeasonCard";
import ResumeShelf from "../../components/ResumeShelf";
import SuggestTopicCard from "../../components/SuggestTopicCard";
import { setPageContext, trackEvent } from "../../utils/analytics";
import { Flame, Pin } from "lucide-react";
import { normalizeImageUrl } from "../../utils/imageUrl";
import GeneratedCover from "../../components/GeneratedCover";
import CoverImage from "../../components/CoverImage";
import { markHomeUsed, prerendered, prerenderedHome } from "../../utils/prerendered";
import { useToast } from "../../hooks/useToast";
import { Loading } from "../../components/Skeleton";

// Múltiplos de 3: a grade tem 3 colunas e as linhas ficam completas
const PAGE_SIZES = [6, 12, 24, 48];

// Ordem da lista: valor na URL (?ordem=) → valor da API. "recentes" é o padrão
// e não aparece na URL.
const SORTS = [
  { value: "recentes", api: "recent", label: "Mais recentes" },
  { value: "antigos", api: "oldest", label: "Mais antigos" },
  { value: "populares", api: "popular", label: "Mais lidos" },
  { value: "az", api: "az", label: "Título (A–Z)" },
];

// Contêiner de cada formato de visualização
const LAYOUT = {
  grid: "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-8",
  list: "space-y-6",
  compact: "divide-y divide-gray-200! dark:divide-gray-800! border-y border-gray-200 dark:border-gray-800",
};

// Card da lista: só o que o PostCard mostra
function normalizePost(post) {
  return {
    id: post._id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    category: post.category,
    season: post.season || null,
    coverImage: post.coverImage || null,
    coverImageAlt: post.coverImageAlt || "",
    publishedAt: post.publishedAt || post.createdAt,
    readingMinutes: post.readingMinutes || null,
  };
}

// Destaques da semana: ranking numerado, compacto, para não competir com os fixados
function WeeklyHighlights({ posts, categories }) {
  return (
    <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
      {posts.map((post, i) => {
        const categoryLabel = categories.find((c) => c.slug === post.category)?.label;
        const cover = normalizeImageUrl(post.coverImage);
        return (
          <li key={post._id}>
            <Link
              to={`/blog/${post.slug}`}
              onClick={() => trackEvent("highlight_click", { post_slug: post.slug, position: i + 1 })}
              className="group flex items-center gap-4 rounded-xl p-2 -m-2 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
            >
              <span className="shrink-0 w-8 text-3xl font-bold text-gray-300 dark:text-gray-600 tabular-nums text-center">{i + 1}</span>
              <div className="w-20 shrink-0 aspect-video rounded-md overflow-hidden bg-gray-100 dark:bg-gray-800">
                {cover ? (
                  <CoverImage src={cover} alt={post.coverImageAlt || ""} width={160} height={90} sizes="80px" className="w-full h-full object-cover" />
                ) : (
                  <GeneratedCover post={post} title={post.title} category={post.category} categoryLabel={categoryLabel} size="sm" />
                )}
              </div>
              <div className="min-w-0">
                {categoryLabel && <p className="text-xs text-gray-500 dark:text-gray-300">{categoryLabel}</p>}
                <h3 className="font-semibold leading-snug text-gray-900 dark:text-gray-100 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {post.title}
                </h3>
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export default function BlogHome() {
  const siteFaq = useSiteFaq();
  const [searchParams, setSearchParams] = useSearchParams();

  // Fonte de verdade: array de categorias ativas, suporta múltiplos valores
  // URL: /blog?categoria=tecnologia&categoria=design
  const activeCategories = searchParams.getAll("categoria");
  // Página atual na URL (/blog?pagina=2) — trocar filtro volta para a 1
  const page = Math.max(1, parseInt(searchParams.get("pagina")) || 1);
  // Busca na URL (/blog?q=seo): dá para compartilhar e voltar a ela
  const search = searchParams.get("q") || "";
  // Ordem na URL (/blog?ordem=antigos): volta igual ao recarregar ou compartilhar
  const sort = SORTS.find((s) => s.value === searchParams.get("ordem")) || SORTS[0];

  const [pageSize, setPageSize] = usePageSize("blog-page-size", PAGE_SIZES, 12);

  // Primeiro carregamento de /blog sem filtro: lista, vitrine, categorias e
  // seasons já vêm no HTML (api/prerender.js) — nada "pula" quando a API responde
  const [initial] = useState(() =>
    page === 1 && activeCategories.length === 0 && !search && sort.value === "recentes"
      ? prerenderedHome()
      : null
  );
  // A busca que a tela pede agora (filtros, página, tamanho, ordem)
  const catsKey = activeCategories.join(",");
  const queryKey = JSON.stringify([catsKey, search, page, pageSize, sort.api]);

  // Lista na tela e de qual busca ela veio. Carregando = ainda não chegou a da
  // busca atual (sem estado "loading" separado que possa ficar dessincronizado)
  const [listing, setListing] = useState(() =>
    initial
      ? {
          key: queryKey,
          posts: initial.posts.slice(0, pageSize).map(normalizePost),
          totalPages: Math.max(1, Math.ceil(initial.total / pageSize)),
          total: initial.total,
        }
      : { key: null, posts: [], totalPages: 1, total: 0 }
  );
  const { posts, totalPages, total } = listing;
  const loading = listing.key !== queryKey;
  const showToast = useToast();
  const [categories, setCategories] = useState(() => prerendered("categories") || []);
  // Seasons públicas (com episódio publicado): selo "Season" nos cards
  const [seasons, setSeasons] = useState(() => prerendered("seasons") || []);
  const [view, setView] = useViewMode("blog-view", ["grid", "list", "compact"], "grid");
  // Vitrine (só na 1ª página sem filtro): fixados no painel e destaques da semana
  const [pinned, setPinned] = useState(() => initial?.pinned || []);
  const [highlights, setHighlights] = useState(() => initial?.highlights || []);

  useEffect(() => {
    SubscriberService.getCategories().then(setCategories).catch(() => {});
    SeasonsService.getPublic().then(setSeasons).catch(() => {});
    if (initial) return;
    PostsService.getPinned().then(setPinned).catch(() => {});
    PostsService.getHighlights().then(setHighlights).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Busca a lista sempre que a busca pedida muda. A primeira página sem filtro já
  // veio do prerender (listing.key === queryKey): nada a buscar.
  const sortApi = sort.api;
  const listingKey = listing.key;
  useEffect(() => {
    if (listingKey === queryKey) return;

    // Mudou de filtro/página antes da resposta: a antiga é descartada
    let current = true;
    const categoriesFilter = catsKey ? catsKey.split(",") : [];
    // Sem filtro, os fixados ficam só na vitrine (em todas as páginas, para a
    // paginação não pular nem repetir posts)
    const excludePinned = categoriesFilter.length === 0 && !search;
    PostsService.getPublished(page, pageSize, { categories: categoriesFilter, search, excludePinned, sort: sortApi })
      .then(({ posts: data, totalPages: pages, total: count }) => {
        if (!current) return;
        setListing({ key: queryKey, posts: data.map(normalizePost), totalPages: pages || 1, total: count ?? data.length });
        // "search" = evento recomendado do GA4; busca sem resultado = pauta que falta
        if (search && page === 1) {
          trackEvent("search", { search_term: search, results_count: count ?? data.length });
        }
      })
      .catch(() => {
        if (!current) return;
        setListing({ key: queryKey, posts: [], totalPages: 1, total: 0 });
        showToast("Erro ao carregar posts", "error");
      });
    return () => {
      current = false;
    };
  }, [queryKey, listingKey, catsKey, search, page, pageSize, sortApi, showToast]);

  // A home pré-renderizada vale só para o primeiro carregamento (utils/prerendered)
  useEffect(() => {
    if (initial) markHomeUsed();
  }, [initial]);

  useEffect(() => {
    setPageContext({ page_type: "home" });
  }, []);

  // Links "FAQ" (/blog#faq) e "Assinar newsletter" (/blog#assinar) vindos de outra
  // página: os dois ficam abaixo da lista, então só rola quando os posts já ocuparam o espaço deles
  useEffect(() => {
    const alvo = { "#faq": "faq", "#assinar": "assinar" }[window.location.hash];
    if (loading || !alvo) return;
    document.getElementById(alvo)?.scrollIntoView();
  }, [loading]);

  // Chip clicado → toggle no array, atualiza URL com múltiplos params
  const handleCategoryChange = (newCats) => {
    if (newCats?.length) {
      trackEvent("filter_category", { categories: newCats.join(","), categories_count: newCats.length });
    }
    // Troca de categoria mantém a busca e volta para a página 1
    const params = new URLSearchParams();
    (newCats || []).forEach((cat) => params.append("categoria", cat));
    if (search) params.set("q", search);
    if (sort.value !== "recentes") params.set("ordem", sort.value);
    setSearchParams(params);
  };

  // Nova ordem mantém filtros e busca e volta para a página 1
  const changeSort = (value) => {
    const params = new URLSearchParams(searchParams);
    if (value === "recentes") params.delete("ordem");
    else params.set("ordem", value);
    params.delete("pagina");
    setSearchParams(params);
    trackEvent("sort_posts", { sort: value });
  };

  // O FilterBar chama onSearch ao montar com o termo atual; só mexe na URL se mudou.
  // replace: cada pausa na digitação não vira uma entrada no histórico
  const handleSearch = (val) => {
    if (val === search) return;
    const params = new URLSearchParams(searchParams);
    if (val) params.set("q", val);
    else params.delete("q");
    params.delete("pagina");
    setSearchParams(params, { replace: true });
  };

  // Novo tamanho volta para a página 1 (a atual pode nem existir mais)
  const changePageSize = (size) => {
    setPageSize(size);
    goToPage(1);
  };

  const goToPage = (p) => {
    const params = new URLSearchParams(searchParams);
    if (p > 1) params.set("pagina", String(p));
    else params.delete("pagina");
    setSearchParams(params);
    // Só rola se o topo da lista saiu da tela (paginação fica no fim da lista)
    const list = document.getElementById("posts");
    if (list && list.getBoundingClientRect().top < 0) {
      list.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const changeView = (next) => {
    setView(next);
    trackEvent("change_view", { view_mode: next });
  };

  const clearFilters = () => setSearchParams({});

  const hasActiveFilters = activeCategories.length > 0 || Boolean(search);
  // Vitrine no topo: a capa do 1º fixado é a maior imagem visível; senão, a do 1º da lista
  const showcaseOnTop = (pinned.length > 0 || highlights.length > 0) && page === 1 && !hasActiveFilters;

  // Labels das categorias ativas (para título dinâmico e empty state)
  const activeCatLabels = activeCategories
    .map((slug) => categories.find((c) => c.slug === slug)?.label || slug)
    .filter(Boolean);

  return (
    <BlogLayout>
      <SEO url="/blog" />
      <BlogSchema posts={posts} faq={siteFaq.blog} />

      {/* Hero */}
      <section aria-labelledby="hero-titulo" className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-6 py-16 md:py-20 flex flex-col md:flex-row items-center gap-10">
          <div className="flex-1 text-center md:text-left">
            <h1 id="hero-titulo" className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 leading-tight md:leading-10">
              Tráfego pago, dados e código, medidos de ponta a ponta.
            </h1>
            {/* Texto do topo: decisão D6 do Marcos (26/12/2026), opção A do PR #110. */}
            <p className="mt-4 text-base text-gray-500 dark:text-gray-300 leading-relaxed max-w-xl">
              O que eu testo em campanhas e sites, com os números, as fontes e o
              que não deu certo. Por{" "}
              <a
                href={PORTFOLIO_URL}
                rel="author"
                className="font-medium text-gray-700 dark:text-gray-200 hover:underline"
              >
                {AUTHOR_NAME}
              </a>
              .
            </p>
            {/* Inscrição no próprio topo (T8, 25/12/2026): antes o botão só rolava até a caixa do
                fim, a ~5.500 px. A caixa do fim continua; esta tem anchorId próprio para o
                #assinar do cabeçalho seguir indo para a do fim. */}
            <div className="mt-6 max-w-xl text-left" data-testid="home-topo-inscricao">
              <SubscribeForm
                compact
                location="home_topo"
                anchorId="assinar-topo"
                title="Receba os próximos artigos por e-mail"
              />
            </div>
          </div>

          <img
            src={authorPhoto}
            // Exibida a 96/128 px: 256 cobre telas 2x; a de 400 só em telas 3x
            srcSet={`${authorPhoto} 256w, ${authorPhotoLarge} 400w`}
            sizes="(min-width: 768px) 128px, 96px"
            alt={AUTHOR_NAME}
            width={128}
            height={128}
            decoding="async"
            className="shrink-0 w-24 h-24 md:w-32 md:h-32 rounded-full object-cover object-top shadow-lg"
          />
        </div>
      </section>

      {/* Fixados: só na primeira página, sem filtro */}
      {pinned.length > 0 && page === 1 && !hasActiveFilters && (
        <section aria-labelledby="fixados" className="max-w-5xl mx-auto px-6 pt-10">
          <h2 id="fixados" className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            <Pin size={20} className="text-amber-600 dark:text-amber-400" /> Comece por aqui
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {pinned.map((post, i) => (
              <PostCard
                key={post._id}
                post={normalizePost(post)}
                badge="Fixado"
                priority={i === 0}
                categoryLabel={categories.find((c) => c.slug === post.category)?.label}
                seasonLabel={seasons.find((s) => s.slug === post.season)?.title}
              />
            ))}
          </div>
        </section>
      )}

      {/* Destaques da semana: mais lidos dos últimos 7 dias (+ escolhidos no painel) */}
      {highlights.length > 0 && page === 1 && !hasActiveFilters && (
        <section aria-labelledby="destaques-semana" className="max-w-5xl mx-auto px-6 pt-10">
          <div className="mb-4">
            <h2 id="destaques-semana" className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-gray-100">
              <Flame size={20} className="text-orange-500" /> Destaques da semana
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-300">Os artigos mais lidos dos últimos 7 dias.</p>
          </div>
          <WeeklyHighlights posts={highlights} categories={categories} />
        </section>
      )}

      {/* Retome a leitura: posts começados neste navegador (só na primeira página, sem filtro) */}
      {page === 1 && !hasActiveFilters && <ResumeShelf categories={categories} />}

      {/* Destaque das seasons: só na primeira página, sem filtro */}
      {seasons.length > 0 && page === 1 && !hasActiveFilters && (
        <section aria-labelledby="seasons-destaque" className="max-w-5xl mx-auto px-6 pt-10">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 id="seasons-destaque" className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Seasons
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-300">
                Artigos em sequência para aprender um assunto do começo ao fim.
              </p>
            </div>
            {seasons.length > 3 && (
              <Link to="/seasons" className="shrink-0 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
                Ver todas →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {seasons.slice(0, 3).map((season) => (
              <SeasonCard key={season.slug} season={season} headingLevel="h3" />
            ))}
          </div>
        </section>
      )}

      {/* Posts */}
      {/* scroll-mt: o título não fica escondido atrás do header fixo */}
      <main id="posts" className="max-w-5xl mx-auto px-6 py-10 scroll-mt-16">

        {/* Título dinâmico — só quando 1 categoria ativa */}
        {activeCategories.length === 1 && activeCatLabels[0] && (
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">
            Posts sobre {activeCatLabels[0]}
          </h2>
        )}

        {/* Chips de categoria — multiSelect para acumulação */}
        {categories.length > 0 && (
          <div className="mb-4">
            <FilterChips
              options={categories}
              selected={activeCategories}
              onChange={handleCategoryChange}
              allLabel="Todas as categorias"
              multiSelect={true}
            />
          </div>
        )}

        {/* Busca + formato */}
        {/* Celular: busca em cima, ordem e formato embaixo */}
        <div className="mb-6 flex flex-wrap sm:flex-nowrap items-start gap-3">
          <div className="w-full sm:w-auto sm:flex-1 min-w-0">
            <FilterBar
              onSearch={handleSearch}
              showDateRange={false}
              onClear={clearFilters}
              searchValue={search}
              hasActiveFilters={hasActiveFilters}
              searchPlaceholder="Buscar artigo..."
            />
          </div>
          <label htmlFor="ordem" className="sr-only">Ordenar artigos</label>
          <select
            id="ordem"
            name="ordem"
            value={sort.value}
            onChange={(e) => changeSort(e.target.value)}
            title="Ordenar artigos"
            className="flex-1 sm:flex-none min-w-0 h-10 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 text-sm text-gray-700 dark:text-gray-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <ViewToggle value={view} onChange={changeView} />
        </div>

        {loading && (
          <Loading label="Carregando posts" className={LAYOUT[view]}>
            {Array.from({ length: 6 }).map((_, i) => (
              <PostCardSkeleton key={i} variant={view} />
            ))}
          </Loading>
        )}

        {!loading && posts.length === 0 && (
          <EmptyState
            title={
              activeCategories.length === 1
                ? `Nenhum post sobre ${activeCatLabels[0]} ainda`
                : activeCategories.length > 1
                ? "Nenhum post para os filtros selecionados"
                : "Nenhum post encontrado"
            }
            description={
              activeCategories.length > 0
                ? "Confira outras categorias!"
                : "Tente outros filtros ou aguarde novos artigos."
            }
          />
        )}

        {!loading && posts.length > 0 && (
          <div className={LAYOUT[view]}>
            {posts.map((post, i) => (
              <PostCard
                key={post.id}
                post={post}
                variant={view}
                priority={i === 0 && !showcaseOnTop}
                categoryLabel={categories.find((c) => c.slug === post.category)?.label}
                seasonLabel={seasons.find((s) => s.slug === post.season)?.title}
              />
            ))}
          </div>
        )}

        {!loading && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={goToPage}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZES}
            onPageSizeChange={changePageSize}
            total={total}
            className="mt-10"
          />
        )}

        <PreDiagnosticoCard location="home" className="mt-16 max-w-3xl" />

        <SuggestTopicCard location="home" className="mt-12" />

        <PostFaq items={siteFaq.blog} className="mt-16 max-w-3xl" />

        <div className="mt-12">
          <InscricaoFimLista location="home" />
        </div>
      </main>
    </BlogLayout>
  );
}
