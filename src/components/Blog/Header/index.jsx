import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Menu, X, ChevronDown, BookMarked } from "lucide-react";
import { useFavorites } from "../../../utils/favorites";
import { useReadingHistory } from "../../../utils/readingHistory";
import { useFeatures } from "../../../utils/features";
import SubscriberService from "../../../services/subscriber.service";
import { linkAssinar } from "../../../utils/linkAssinar";
import { jaAssina } from "../../../utils/newsletterAssinante";
import SeasonsService from "../../../services/seasons.service";
import ThemeToggle from "../../ThemeToggle";
import SkinToggle from "../../SkinToggle";
import { prerendered } from "../../../utils/prerendered";
import { SuggestTopicChip } from "../../SuggestTopicCard";
import { trackEvent } from "../../../utils/analytics";
import { SERVICES_URL } from "../../../utils/clusterServices";

const VISIBLE_CATEGORIES_COUNT = 3;

// activeNav: item ativo definido pela página ("" = Todos, "seasons" ou slug da
// categoria). Sem ele, deduz pela URL.
export default function BlogHeader({ activeNav }) {
  // Valores do prerender: o menu já nasce completo, sem itens surgindo depois
  const [categories, setCategories] = useState(() => prerendered("categories") || []);
  // Link "Seasons" só aparece quando existe season com episódio publicado
  const [hasSeasons, setHasSeasons] = useState(() => (prerendered("seasons") || []).length > 0);
  const { pathname } = useLocation();
  const onSeasons = pathname.startsWith("/seasons");
  const onReadings = pathname === "/favoritos";
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);
  // Link "Favoritos" só aparece quando há post salvo neste navegador
  const favoritesCount = useFavorites().length;
  // "Minhas leituras" aparece com favorito salvo ou post começado neste navegador
  const historyCount = Object.keys(useReadingHistory()).length;
  const { readingHistory } = useFeatures();
  const showReadings = favoritesCount > 0 || (readingHistory && historyCount > 0);

  const visibleCategories = categories.slice(0, VISIBLE_CATEGORIES_COUNT);
  const moreCategories = categories.slice(VISIBLE_CATEGORIES_COUNT);

  const [searchParams] = useSearchParams();
  // Suporta múltiplas categorias: /blog?categoria=a&categoria=b
  const activeCategories = searchParams.getAll("categoria");
  // Item ativo: o da página (post → categoria, episódio → Seasons) ou, pela URL,
  // Seasons, "Todos" sem filtro, ou a categoria quando só uma está ativa
  const current =
    activeNav !== undefined
      ? activeNav
      : onSeasons
      ? "seasons"
      : activeCategories.length === 0
      ? ""
      : activeCategories.length === 1
      ? activeCategories[0]
      : null;
  // "Mais ▾" recebe estilo ativo quando a categoria ativa está dentro do dropdown
  const isMoreActive = moreCategories.some((cat) => cat.slug === current);

  useEffect(() => {
    SubscriberService.getCategories()
      .then(setCategories)
      .catch(() => {});
    SeasonsService.getPublic()
      .then((list) => setHasSeasons(list.length > 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Fecha drawer com Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Fecha dropdown "Mais" ao clicar fora
  useEffect(() => {
    const onClickOutside = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Catálogo de serviços (outro domínio, sem UTM)
  const trackServices = (location) => () => trackEvent("service_click", { item_id: "catalogo", link_location: location });

  const navLinkClass = (slug) => {
    const isActive = slug === current;
    return `px-3 py-1.5 text-sm rounded-md transition whitespace-nowrap ${
      isActive
        ? "font-semibold text-blue-600 dark:text-blue-400 underline underline-offset-2"
        : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
    }`;
  };

  return (
    <header
      className={`skin-header sticky top-0 z-50 bg-white dark:bg-gray-900 transition-shadow duration-200 ${
        scrolled
          ? "shadow-md"
          : "border-b border-gray-100 dark:border-gray-800"
      }`}
    >
      <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-4">
        {/* Logo */}
        <Link
          to="/blog"
          className="skin-logo font-bold text-lg text-gray-900 dark:text-gray-100 shrink-0"
        >
          marck0101
        </Link>

        {/* Desktop nav — todas as categorias com scroll horizontal */}
        <nav aria-label="Categorias" className="hidden md:flex items-center flex-1 min-w-0 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1">
            <Link
              to="/blog"
              className={navLinkClass("")}
            >
              Todos
            </Link>

            {hasSeasons && (
              <Link to="/seasons" className={navLinkClass("seasons")}>
                Seasons
              </Link>
            )}

            {visibleCategories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/blog?categoria=${cat.slug}`}
                className={navLinkClass(cat.slug)}
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </nav>

        {/* Dropdown "Mais" — fora do <nav> com overflow-x-auto para o menu não ser cortado */}
        {/* "Mais" sempre existe: leva "Serviços" (e as categorias que não cabem no menu) */}
        {(
          <div className="hidden md:block relative shrink-0" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`px-3 py-1.5 text-sm rounded-md transition whitespace-nowrap inline-flex items-center gap-1 ${
                isMoreActive
                  ? "font-semibold text-blue-600 dark:text-blue-400 underline underline-offset-2"
                  : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
              aria-haspopup="true"
              aria-expanded={moreOpen}
            >
              Mais
              <ChevronDown size={14} />
            </button>

            <div
              className={`absolute left-0 top-full mt-1 min-w-40 rounded-md border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg py-1 transition-all duration-150 ${
                moreOpen
                  ? "opacity-100 translate-y-0 visible"
                  : "opacity-0 -translate-y-1 invisible pointer-events-none"
              }`}
            >
              <a
                href={SERVICES_URL}
                data-testid="servicos-link"
                onClick={() => {
                  trackServices("header")();
                  setMoreOpen(false);
                }}
                className="block px-3 py-1.5 text-sm transition whitespace-nowrap text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Serviços
              </a>
              {moreCategories.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/blog?categoria=${cat.slug}`}
                  onClick={() => setMoreOpen(false)}
                  className={`block px-3 py-1.5 text-sm transition whitespace-nowrap ${
                    cat.slug === current
                      ? "font-semibold text-blue-600 dark:text-blue-400 underline underline-offset-2"
                      : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
                  }`}
                >
                  {cat.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Direita: theme toggle + assinar + hamburger (acesso do autor fica no rodapé) */}
        <div className="flex items-center gap-1 md:gap-2 shrink-0 ml-auto">
          {showReadings && (
            // Liga/desliga: em Minhas leituras, o mesmo botão volta para todas as publicações
            <Link
              to={onReadings ? "/blog" : "/favoritos"}
              aria-pressed={onReadings}
              aria-label={
                onReadings
                  ? "Sair de Minhas leituras e ver todas as publicações"
                  : favoritesCount > 0
                  ? `Minhas leituras (${favoritesCount} favoritos)`
                  : "Minhas leituras"
              }
              title={onReadings ? "Ver todas as publicações" : "Minhas leituras"}
              className={`relative inline-flex items-center justify-center p-2 max-md:size-11 rounded-md transition ${
                onReadings
                  ? "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 ring-1 ring-blue-200 dark:ring-blue-800"
                  : "text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              <BookMarked size={18} />
              {favoritesCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-semibold leading-4 text-center tabular-nums">
                  {favoritesCount}
                </span>
              )}
            </Link>
          )}

          <SuggestTopicChip location="header" className="max-lg:hidden" />

          <ThemeToggle />
          <SkinToggle />

          <a
            href={linkAssinar(pathname, { cabecalho: true, assinante: jaAssina() })}
            className="hidden md:inline-flex items-center px-4 py-1.5 rounded-full bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
          >
            Assinar
          </a>

          <button
            onClick={() => setMenuOpen((v) => !v)}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="menu-celular"
            className="md:hidden inline-flex items-center justify-center size-11 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div id="menu-celular" className="md:hidden border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-6 py-4 flex flex-col gap-1">
          {/* Todos */}
          <Link
            to="/blog"
            onClick={() => setMenuOpen(false)}
            className={`text-sm py-3 px-2 rounded-md transition ${
              current === ""
                ? "font-semibold text-blue-600 dark:text-blue-400"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            Todos
          </Link>

          {hasSeasons && (
            <Link
              to="/seasons"
              onClick={() => setMenuOpen(false)}
              className={`text-sm py-3 px-2 rounded-md transition ${
                current === "seasons"
                  ? "font-semibold text-blue-600 dark:text-blue-400"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              Seasons
            </Link>
          )}

          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/blog?categoria=${cat.slug}`}
              onClick={() => setMenuOpen(false)}
              className={`text-sm py-3 px-2 rounded-md transition ${
                cat.slug === current
                  ? "font-semibold text-blue-600 dark:text-blue-400"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              {cat.label}
            </Link>
          ))}

          <a
            href={SERVICES_URL}
            onClick={() => {
              trackServices("mobile_menu")();
              setMenuOpen(false);
            }}
            className="text-sm py-3 px-2 rounded-md transition text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Serviços
          </a>

          <div className="border-t border-gray-100 dark:border-gray-800 mt-2 pt-2 flex flex-col gap-2">
            <SuggestTopicChip location="mobile_menu" className="justify-center min-h-11 py-2" onClick={() => setMenuOpen(false)} />
            <a
              href={linkAssinar(pathname, { cabecalho: true, assinante: jaAssina() })}
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-full bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
            >
              Assinar newsletter
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
