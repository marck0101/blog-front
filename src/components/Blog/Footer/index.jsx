import { useContext } from "react";
import { Link, useLocation } from "react-router-dom";
import { AuthContext } from "../../../context/authContext";
import { MessageCircle } from "lucide-react";
import { Linkedin, Github } from "../../BrandIcons";
import authorPhoto from "../../../assets/author-96.webp?no-inline";
import { contactMethod, openCookiePreferences, trackEvent } from "../../../utils/analytics";
import { useFeatures } from "../../../utils/features";
import { SERVICES_URL } from "../../../utils/clusterServices";
import { WHATSAPP_URL } from "../../../config/contato";
import { linkAssinar } from "../../../utils/linkAssinar";
import { PRE_DIAGNOSTICO_LINK, TEMAS, temaUrl } from "../../../utils/temas";

// WhatsApp/email = contato (conversão; vai também para o Pixel); demais = rede social
function trackFooterLink(label, href) {
  const method = contactMethod(href);
  if (method) {
    trackEvent("contact", { method, link_location: "footer" }, { pixel: "Contact" });
  } else {
    trackEvent("social_click", { network: label.toLowerCase(), link_location: "footer" });
  }
}

const SOCIAL_LINKS = [
  {
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/marcos-henrique-corr%C3%AAa-618392209/",
    icon: Linkedin,
    hoverColor: "hover:text-[#0077B5]",
  },
  {
    label: "GitHub",
    url: "https://github.com/marck0101",
    icon: Github,
    hoverColor: "hover:text-gray-900 dark:hover:text-gray-100",
  },
  {
    label: "WhatsApp",
    url: WHATSAPP_URL,
    icon: MessageCircle,
    hoverColor: "hover:text-[#25D366]",
  },
];

const QUICK_LINKS = [
  { label: "Início", to: "/blog" },
  { label: "Blog", to: "/blog" },
  { label: "Sobre o autor", to: "/sobre" },
  PRE_DIAGNOSTICO_LINK,
  { label: "Privacidade", to: "/privacidade" },
];

export default function BlogFooter() {
  const year = new Date().getFullYear();
  // Logado vai direto ao painel; senão, ao login
  const { user } = useContext(AuthContext);
  const { suggestions } = useFeatures();
  const { pathname } = useLocation();

  return (
    <footer className="skin-footer bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 mt-16">
      <div className="max-w-5xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        {/* Coluna esquerda — logo + descrição */}
        <div>
          <div className="flex items-center gap-3">
            <img
              src={authorPhoto}
              alt="Marcos Henrique Corrêa"
              width={40}
              height={40}
              loading="lazy"
              decoding="async"
              className="w-10 h-10 rounded-full object-cover object-top shrink-0"
            />
            <Link
              to="/blog"
              className="font-bold text-lg text-gray-900 dark:text-gray-100"
            >
              marck0101
            </Link>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-3 leading-relaxed">
            Blog do Marcos Henrique Corrêa sobre marketing digital, tráfego pago e
            growth. Estratégias práticas para quem quer resultados reais.
          </p>
          <a
            href="https://marck0101.com.br/"
            onClick={() => trackEvent("portfolio_click", { link_location: "footer" })}
            rel="author"
            className="inline-flex items-center max-md:min-h-11 mt-3 max-md:mt-1 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Conheça o autor e o portfólio →
          </a>
        </div>

        {/* Coluna central — links rápidos */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 mb-4">
            Navegação
          </h2>
          <ul className="md:space-y-2">
            {QUICK_LINKS.map((link) => (
              <li key={link.label}>
                <Link
                  to={link.to}
                  className="inline-flex items-center max-md:min-h-11 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href={SERVICES_URL}
                onClick={() => trackEvent("service_click", { item_id: "catalogo", link_location: "footer" })}
                className="inline-flex items-center max-md:min-h-11 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition"
              >
                Serviços
              </a>
            </li>
            <li>
              <a
                href={linkAssinar(pathname)}
                className="inline-flex items-center max-md:min-h-11 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition"
              >
                Assinar newsletter
              </a>
            </li>
            {suggestions && (
              <li>
                <Link
                  to={pathname === "/sugestoes" ? "/sugestoes" : `/sugestoes?de=${encodeURIComponent(pathname)}`}
                  onClick={() => trackEvent("suggestion_link_click", { link_location: "footer" })}
                  className="inline-flex items-center max-md:min-h-11 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition"
                >
                  Sugira um tema
                </Link>
              </li>
            )}
            <li>
              <Link
                to="/blog#faq"
                className="inline-flex items-center max-md:min-h-11 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition"
              >
                FAQ
              </Link>
            </li>
            <li>
              <a
                href="mailto:marck.mhc@gmail.com"
                onClick={() => trackFooterLink("Email", "mailto:")}
                className="inline-flex items-center max-md:min-h-11 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition"
              >
                Contato
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={openCookiePreferences}
                className="inline-flex items-center max-md:min-h-11 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition"
              >
                Preferências de cookies
              </button>
            </li>
          </ul>
        </div>

        {/* Temas do blog */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 mb-4">
            Temas
          </h2>
          <ul className="md:space-y-2">
            {TEMAS.map((t) => (
              <li key={t.slug}>
                <Link
                  to={temaUrl(t.slug)}
                  className="inline-flex items-center max-md:min-h-11 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition"
                >
                  {t.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Coluna direita — redes sociais */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 mb-4">
            Redes sociais
          </h2>
          <ul className="md:space-y-3">
            {SOCIAL_LINKS.map(({ label, url, icon: Icon, hoverColor }) => (
              <li key={label}>
                <a
                  href={url}
                  onClick={() => trackFooterLink(label, url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-2 max-md:min-h-11 text-sm text-gray-500 dark:text-gray-300 ${hoverColor} transition`}
                >
                  <Icon size={20} />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-6 py-4 text-center text-xs text-gray-500 dark:text-gray-300">
          © {year} Marcos Henrique Corrêa (marck0101) · Todos os direitos reservados ·{" "}
          <Link
            to={user ? "/admin" : "/admin/login"}
            rel="nofollow"
            className="hover:text-gray-800 dark:hover:text-gray-100 hover:underline"
          >
            {user ? "Painel do autor" : "Área do autor"}
          </Link>
        </div>
      </div>
    </footer>
  );
}
