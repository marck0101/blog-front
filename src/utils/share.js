import { SITE_URL } from "../seo/site";
import PostsService from "../services/posts.service";
import { trackEvent } from "./analytics";

// Canais aceitos pela API (mesma lista de postStats.service.js)
export const SHARE_CHANNELS = {
  whatsapp: "WhatsApp",
  linkedin: "LinkedIn",
  x: "X",
  facebook: "Facebook",
  telegram: "Telegram",
  email: "Email",
  copy: "Link copiado",
  native: "Menu do celular",
};

// Padrão de UTM 1.2 (botões de compartilhar do blog): o canal interno (usado na
// API e no GA4 "share") vira o utm_source. Só copy e native mudam de nome.
const UTM_SOURCE = { copy: "copiar-link", native: "nativo" };
const CHANNEL_BY_UTM_SOURCE = Object.fromEntries(Object.entries(UTM_SOURCE).map(([channel, source]) => [source, channel]));
export const SHARE_POSITIONS = ["topo", "fim"];

// minúsculas, sem acento, só letras/números/hífen
export const utmSlug = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Link do post com UTM de compartilhamento (Padrão de UTM 1.2):
 * utm_source=<rede | email | copiar-link>, utm_medium=social (email: email),
 * utm_campaign=post-<slug>, utm_content=topo|fim (posição do botão).
 * O canonical da página e os links internos continuam sem UTM.
 */
export function shareUrl(slug, channel, position = "topo") {
  const params = new URLSearchParams({
    utm_source: UTM_SOURCE[channel] || channel,
    utm_medium: channel === "email" ? "email" : "social",
    utm_campaign: `post-${utmSlug(slug)}`,
    utm_content: SHARE_POSITIONS.includes(position) ? position : "topo",
  });
  return `${SITE_URL}/blog/${slug}?${params}`;
}

// URL da rede para abrir em nova aba (null = canal sem página própria)
export function networkUrl(channel, { url, title }) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  switch (channel) {
    case "whatsapp":
      return `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`;
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
    case "x":
      return `https://x.com/intent/post?text=${t}&url=${u}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    case "telegram":
      return `https://t.me/share/url?url=${u}&text=${t}`;
    case "email":
      return `mailto:?subject=${t}&body=${encodeURIComponent(`Achei que você ia gostar deste artigo:\n\n${title}\n${url}`)}`;
    default:
      return null;
  }
}

// Conta o compartilhamento (API, anônimo) e manda o evento "share" do GA4
export function recordShare(post, channel, location = "post") {
  PostsService.engage(post._id || post.id, "share", channel);
  trackEvent("share", {
    method: channel,
    content_type: "article",
    item_id: post.slug,
    post_category: post.category,
    link_location: location,
  });
}

/**
 * Canal de quem chegou por um link compartilhado, ou null. Aceita o padrão novo
 * (medium social/email + campaign post-<slug> do próprio post) e o antigo
 * (utm_medium=share), que ainda circula em links já compartilhados.
 */
export function shareVisitChannel(slug, search) {
  const params = new URLSearchParams(search);
  const source = (params.get("utm_source") || "").toLowerCase();
  const medium = params.get("utm_medium");
  const channel = CHANNEL_BY_UTM_SOURCE[source] || source;
  if (!SHARE_CHANNELS[channel]) return null;
  if (medium === "share") return channel; // legado
  const expected = channel === "email" ? "email" : "social";
  if (medium === expected && params.get("utm_campaign") === `post-${utmSlug(slug)}`) return channel;
  return null;
}

/** Conta uma vez por sessão e por post. */
export function recordShareVisit(post) {
  const channel = shareVisitChannel(post.slug, window.location.search);
  if (!channel) return;

  const key = `share-visit:${post.slug}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, channel);
  } catch {
    /* sem sessionStorage: conta mesmo assim */
  }
  PostsService.engage(post._id || post.id, "share_visit", channel);
}
