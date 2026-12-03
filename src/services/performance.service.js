import api from "./api";
import { METRICS_TIMEOUT_MS } from "./metrics.service";

const PerformanceService = {
  // GA4 + Search Console + leituras internas, lidos do banco (days: 30, 90 ou 365)
  // { days, periodo, periodoAnterior, resumo: { atual, anterior }, porCategoria, porPost, ultimaColeta }
  async overview(days = 30) {
    const { data } = await api.get("/dashboard/performance", { params: { days }, timeout: METRICS_TIMEOUT_MS });
    return data;
  },

  // Buscas em que o post aparece entre as posições 4 e 20 (janela fixa de 28 dias)
  // { configurado, janela, limiares, itens: [{ query, pagePath, post, clicks, impressions, ctr, position }], ultimaColeta }
  async quaseLa() {
    const { data } = await api.get("/dashboard/performance/quase-la", { timeout: METRICS_TIMEOUT_MS });
    return data;
  },

  // Funil da newsletter: clique no CTA -> formulário iniciado -> assinatura (days: 30, 90 ou 365)
  // { configurado, days, periodo, etapas, taxas, assinantes, diferenca }
  async funilNewsletter(days = 30) {
    const { data } = await api.get("/dashboard/performance/funil-newsletter", { params: { days }, timeout: METRICS_TIMEOUT_MS });
    return data;
  },

  // Saúde técnica: PageSpeed (laboratório, celular, a cada 7 dias) da home e dos posts,
  // mais a média de 28 dias dos visitantes (GA4) para LCP, INP e CLS
  // { configurado, campoConfigurado, estrategia, intervaloDias, paginas: [{ url, pagePath, tipo, post, laboratorio, ultimaTentativa, proximaMedicao, campo, campoMotivo }] }
  async saudeTecnica() {
    const { data } = await api.get("/dashboard/performance/saude-tecnica", { timeout: METRICS_TIMEOUT_MS });
    return data;
  },
};

export default PerformanceService;
