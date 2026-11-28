export const AUDIENCE_LABELS = {
  "post-category": "Categoria do post",
  members: "Membros",
  all: "Todos os assinantes",
  categories: "Por categorias",
  selected: "Assinantes específicos",
  lists: "Públicos",
};

export const AUDIENCE_HINTS = {
  members: "Só assinantes ativos marcados como membro.",
  all: "Todos os assinantes ativos, membros ou não.",
  categories: "Assinantes ativos que seguem ao menos uma das categorias.",
  selected: "Apenas as pessoas que você escolher abaixo.",
  lists: "Pessoas ativas de um ou mais públicos (listas importadas ou montadas por você).",
};

// Tipos em que dá para tirar os membros do envio
export const EXCLUDE_MEMBERS_TYPES = ["post-category", "all", "categories", "lists"];

export const emptyAudience = (type = "members") => ({
  type,
  categories: [],
  subscribers: [],
  lists: [],
  excludeMembers: false,
});

/**
 * Público da tela (subscribers como objetos) → formato da API.
 * Com postCategory, "post-category" vira as categorias do post (prévia/contagem);
 * sem ele, mantém "post-category" (salvo no post e resolvido ao publicar).
 */
export function audienceToApi(value, postCategory) {
  const excludeMembers = EXCLUDE_MEMBERS_TYPES.includes(value.type) && Boolean(value.excludeMembers);

  if (value.type === "post-category" && postCategory !== undefined) {
    return { type: "categories", categories: postCategory ? [postCategory] : [], excludeMembers };
  }

  return {
    type: value.type,
    categories: value.categories || [],
    subscribers: (value.subscribers || []).map((s) => s._id ?? s),
    lists: value.lists || [],
    excludeMembers,
  };
}

// Rótulo completo do público, incluindo o "exceto membros".
// Reserva: a API já devolve `audienceLabel` pronto (use campaignAudienceLabel);
// o contrato com o backend está em contracts/regras-cases.json (DUP-05).
export function audienceLabel(audience = {}) {
  const label = AUDIENCE_LABELS[audience.type] ?? "";
  const excludes = audience.excludeMembers && ["all", "categories", "lists"].includes(audience.type);
  return excludes ? `${label} (exceto membros)` : label;
}

export const RECIPIENT_STATUS_LABELS = { sent: "Enviado", failed: "Falhou", pending: "Pendente" };

/**
 * Status do envio como deve aparecer na tela: "sent" só quando todos receberam.
 * failed = ninguém recebeu | partial = parte falhou
 */
export const CAMPAIGN_STATUS = {
  draft: { label: "Rascunho", style: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
  sending: { label: "Enviando", style: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  sent: { label: "Enviado", style: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  partial: { label: "Parcial", style: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  failed: { label: "Falhou", style: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
};

// Reserva da `statusKey` da API (ver campaignStatus abaixo)
export function campaignStatusKey(campaign) {
  if (campaign.status !== "sent") return campaign.status;
  const { sent = 0, failed = 0 } = campaign.stats || {};
  if (failed > 0 && sent === 0) return "failed";
  if (failed > 0) return "partial";
  return "sent";
}

// DUP-05: o backend calcula e devolve; estas duas só leem o campo da API e caem na
// conta local se ele faltar (deploy do back vai antes, mas o cache pode servir resposta velha).
export const campaignStatus = (campaign) => campaign.statusKey ?? campaignStatusKey(campaign);
export const campaignAudienceLabel = (campaign) => campaign.audienceLabel ?? audienceLabel(campaign.audience);
