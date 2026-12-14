import api from "./api";

// Só estas duas chamadas têm limite de tempo (o painel não fica em "Carregando"
// para sempre); o resto do app mantém o comportamento padrão do axios.
export const METRICS_TIMEOUT_MS = 20000;

const MetricsService = {
  // Audiência, origem dos assinantes e desempenho dos envios no período
  async overview(days = 30) {
    const { data } = await api.get("/metrics/overview", { params: { days }, timeout: METRICS_TIMEOUT_MS });
    return data;
  },

  // Favoritos, compartilhamentos por canal, visitas por compartilhamento e comentários
  async engagement(days = 30) {
    const { data } = await api.get("/metrics/engagement", { params: { days }, timeout: METRICS_TIMEOUT_MS });
    return data;
  },

  // Série diária por post: { days, dayKeys, posts: [{ id, title, metrics: { views: { series, total, previous } } }] }
  async content({ days = 30, category = "", season = "", search = "" } = {}) {
    const params = { days };
    if (category) params.category = category;
    if (season) params.season = season;
    if (search) params.search = search;
    const { data } = await api.get("/metrics/content", { params });
    return data;
  },

  // Saldo líquido mensal da newsletter: { months: [{ month: "AAAA-MM", new, unsubscribed, byReason, net }] }
  async monthly(months = 12) {
    const { data } = await api.get("/metrics/subscribers/monthly", { params: { months }, timeout: METRICS_TIMEOUT_MS });
    return data;
  },

  // { links: [{ url, clicks, uniqueClicks }], timeline: [{ day, opens }], automated }
  async campaign(id) {
    const { data } = await api.get(`/metrics/campaigns/${id}`);
    return data;
  },
};

export default MetricsService;
