import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";
import { useContext, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AuthContext } from "../../context/authContext";
import { resolveTheme, setThemePref, watchSystemTheme } from "../../utils/theme";
import { ADMIN_PAGES, ADMIN_GROUPS_CONFIG, ADMIN_MENU_CLASSICO, START_HERE } from "../../config/adminPages";
import { loadFeatures, useAdminTutorial } from "../../utils/features";
import { usePendingComments } from "../../utils/pendingComments";
import { useNewSuggestions } from "../../utils/newSuggestions";
import {
  LogOut,
  FileText,
  Plus,
  Trash,
  ExternalLink,
  LayoutDashboard,
  Gauge,
  Compass,
  Users,
  CalendarDays,
  Mail,
  BarChart3,
  Layers,
  Menu,
  MessageSquare,
  Lightbulb,
  Vote,
  SearchCheck,
  ListChecks,
  Network,
  Pin,
  ShieldCheck,
  ScrollText,
  ToggleRight,
  Moon,
  Sun,
  X,
} from "lucide-react";

// Textos e rotas vêm de config/adminPages.js (fonte única); aqui só os ícones.
const ICONS = {
  posts: FileText, calendar: CalendarDays, seasons: Layers, map: Network, showcase: Pin, trash: Trash,
  subscribers: Users, audiences: ListChecks, campaigns: Mail, comments: MessageSquare, suggestions: Lightbulb, polls: Vote,
  cockpit: Gauge, dashboard: LayoutDashboard, metrics: BarChart3, searchConsole: SearchCheck,
  features: ToggleRight, security: ShieldCheck, audit: ScrollText,
};
const ADMIN_GROUPS = ADMIN_GROUPS_CONFIG.map((group) => ({
  label: group.label,
  links: group.keys.map((key) => ({ ...ADMIN_PAGES[key], key, icon: ICONS[key] })),
}));
const CLASSIC_GROUPS = ADMIN_MENU_CLASSICO.map((group) => ({
  label: group.label,
  links: group.links.map((link) => ({ ...link, icon: ICONS[link.key] })),
}));
const START_LINK = { ...START_HERE, icon: Compass };
// Título da aba: rótulo do menu em uso (modo tutorial liga/desliga os nomes novos)
const titleFor = (tutorial, pathname) =>
  [...(tutorial ? [START_LINK] : []), ...(tutorial ? ADMIN_GROUPS : CLASSIC_GROUPS).flatMap((g) => g.links)].find(
    (l) => l.to === pathname,
  )?.label;

// Título da aba por tela ("Posts · Admin"): ajuda com várias abas abertas
const PAGE_TITLES = [
  ["/admin/create-post", "Novo post"],
  ["/admin/posts/:id", "Editar post"],
  ["/admin/desempenho", "Desempenho"],
  ["/admin/campaigns/new", "Novo envio"],
  ["/admin/campaigns/:id", "Envio"],
];
function pageTitle(pathname, tutorial) {
  const special = PAGE_TITLES.find(([pattern]) => matchPath(pattern, pathname));
  if (special) return special[1];
  return titleFor(tutorial, pathname) || (pathname === START_LINK.to ? START_LINK.label : "Admin");
}

// Onde o botão flutuante "+ novo post" faz sentido (nas outras telas há o "+ Novo …" de cada uma)
const FAB_ROUTES = ["/admin", "/admin/posts"];

/**
 * Navegação do admin: sidebar com texto a partir de 1024px; abaixo disso,
 * barra no topo com menu. A sidebar empurra o conteúdo via classe no <html>
 * (ver global.css), então as páginas não precisam saber dela.
 */
export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const pendingComments = usePendingComments();
  const newSuggestions = useNewSuggestions();
  const badges = { pendingComments, newSuggestions };
  // Modo tutorial (recurso "adminTutorial"): desligado = menu clássico, sem descrições
  const tutorial = useAdminTutorial();
  useEffect(() => {
    loadFeatures();
  }, []);

  const [theme, setTheme] = useState(() => resolveTheme());
  // Guarda a rota em que o menu mobile foi aberto: ao navegar ele fecha sozinho
  const [menuPath, setMenuPath] = useState(null);
  const menuOpen = menuPath === location.pathname;
  const setMenuOpen = (open) => setMenuPath(open ? location.pathname : null);

  useEffect(() => watchSystemTheme(setTheme), []);

  useEffect(() => {
    document.documentElement.classList.add("admin-layout");
    return () => document.documentElement.classList.remove("admin-layout");
  }, []);

  // Esc fecha o menu
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === "Escape" && setMenuPath(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const toggleTheme = () => setTheme(setThemePref(theme === "dark" ? "light" : "dark"));
  const themeLabel = theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro";
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  const isActive = ({ to, match }) =>
    match === "exact" ? location.pathname === to : location.pathname.startsWith(to);

  const itemClass = (active) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
      active
        ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white"
        : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/60"
    }`;

  const renderLink = (link) => (
    <Link
      key={link.to}
      to={link.to}
      title={tutorial ? link.description : undefined}
      aria-current={isActive(link) ? "page" : undefined}
      className={itemClass(isActive(link))}
    >
      <link.icon size={18} className="shrink-0" />
      {tutorial ? (
        <span className="min-w-0 flex flex-col leading-tight">
          <span>{link.label}</span>
          <span className="text-xs font-normal text-gray-500 dark:text-gray-400">{link.description}</span>
        </span>
      ) : (
        link.label
      )}
      {link.badge && badges[link.badge] > 0 && (
        <span
          className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-semibold leading-5 text-center tabular-nums"
          aria-label={`${badges[link.badge]} pendente(s)`}
        >
          {badges[link.badge]}
        </span>
      )}
    </Link>
  );

  const groups = tutorial ? ADMIN_GROUPS : CLASSIC_GROUPS;
  const navLinks = (
    <>
      {tutorial && <div className="space-y-0.5 pt-2">{renderLink(START_LINK)}</div>}
      {groups.map((group) => (
        <div
          key={group.label}
          role={tutorial ? "group" : undefined}
          aria-label={tutorial ? group.label : undefined}
          className="space-y-0.5"
        >
          <p className="px-3 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
            {group.label}
          </p>
          {group.links.map(renderLink)}
        </div>
      ))}
    </>
  );

  const footerActions = (
    <div className="space-y-0.5 pt-3 border-t">
      <Link to="/admin/create-post" className={`${itemClass(false)} text-blue-600 dark:text-blue-400`}>
        <Plus size={18} className="shrink-0" /> Novo post
      </Link>
      <a href="/blog" target="_blank" rel="noopener noreferrer" className={itemClass(false)}>
        <ExternalLink size={18} className="shrink-0" /> Ver blog
      </a>
      <button type="button" onClick={toggleTheme} className={`${itemClass(false)} w-full`}>
        <ThemeIcon size={18} className="shrink-0" /> {themeLabel}
      </button>
      {user && (
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
        >
          <LogOut size={18} className="shrink-0" /> Sair
        </button>
      )}
    </div>
  );

  const showFab = FAB_ROUTES.includes(location.pathname);

  return (
    <>
      <Helmet>
        <title>{`${pageTitle(location.pathname, tutorial)} · Admin`}</title>
      </Helmet>

      {/* SIDEBAR (≥1024px) */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-60 flex-col border-r bg-white dark:bg-gray-900">
        <Link to="/admin" className="px-6 py-5 font-bold text-lg text-gray-900 dark:text-gray-100">
          marck0101 <span className="font-normal text-gray-400">Admin</span>
        </Link>
        <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 pb-3 flex flex-col justify-between gap-4">
          <div>{navLinks}</div>
          {footerActions}
        </nav>
      </aside>

      {/* TOPO (<1024px) */}
      <header className="lg:hidden relative z-40 w-full border-b bg-white dark:bg-gray-900">
        <div className="w-full px-4 sm:px-6 py-3 flex justify-between items-center gap-3">
          <Link to="/admin" className="font-bold text-lg text-gray-900 dark:text-gray-100 truncate">
            marck0101 <span className="font-normal text-gray-400">Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-menu"
            className="p-2 rounded-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen && (
          <nav
            id="admin-mobile-menu"
            aria-label="Admin"
            className="absolute left-0 right-0 top-full border-b bg-white dark:bg-gray-900 shadow-lg"
          >
            <div className="px-4 py-2 max-h-[calc(100vh-4rem)] overflow-y-auto space-y-3">
              <div>{navLinks}</div>
              {footerActions}
            </div>
          </nav>
        )}
      </header>

      {/* Fundo escurecido atrás do menu mobile; toque fora fecha */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black/30" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      )}

      {/* FAB — criar novo post (só no Dashboard e em Posts) */}
      {showFab && (
        <button
          onClick={() => navigate("/admin/create-post")}
          aria-label="Criar novo post"
          title="Criar novo post"
          className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg transition"
        >
          <Plus size={26} />
        </button>
      )}
    </>
  );
}
