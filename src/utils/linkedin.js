import { SITE_URL } from "../seo/site";

// Campos do post do LinkedIn editáveis no painel
export const emptyLinkedIn = () => ({ enabled: false, text: "", imageUrl: "", comment: "" });

// Comentário guardado como modelo: {link} vira a URL do artigo na publicação,
// então trocar o slug depois não deixa o link velho no comentário
export const LINK_TOKEN = "{link}";
export const DEFAULT_COMMENT = `Artigo completo no blog: ${LINK_TOKEN}`;

// Link do artigo com UTM, calculado aqui só para o slug que ainda não foi salvo
// (o servidor devolve o do slug salvo em `linkedinArticleUrl`; ver articleUrlFor).
// Mesma conta de app/utils/slug.js do backend, conferida por contrato (DUP-05).
// O canonical do artigo é sem UTM, então não cria URL duplicada no Google.
// Padrão de UTM 1.2: utm_content=comentario-fixado e campaign com até 100 caracteres.
export function linkedinArticleUrl(slug) {
  const u = new URL(`${SITE_URL}/blog/${slug}`);
  u.searchParams.set("utm_source", "linkedin");
  u.searchParams.set("utm_medium", "social");
  u.searchParams.set("utm_campaign", `post-${slug}`.slice(0, 100));
  u.searchParams.set("utm_content", "comentario-fixado");
  return u.toString();
}

/**
 * Link do LinkedIn para o slug do formulário: usa o que a API calculou quando o slug
 * ainda é o salvo ({ slug, url }); slug novo (prévia) ou campo ausente: conta local.
 */
export function articleUrlFor(slug, saved) {
  if (!slug) return "";
  return saved?.url && saved.slug === slug ? saved.url : linkedinArticleUrl(slug);
}
