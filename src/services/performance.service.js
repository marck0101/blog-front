import api from "./api";
import { METRICS_TIMEOUT_MS } from "./metrics.service";

const PerformanceService = {
  // GA4 + Search Console + leituras internas, lidos do banco (days: 30, 90 ou 365)
  // { days, periodo, periodoAnterior, resumo: { atual, anterior }, porCategoria, porPost, ultimaColeta }
  async overview(days = 30) {
    const { data } = await api.get("/dashboard/performance", { params: { days }, timeout: METRICS_TIMEOUT_MS });
    return data;
  },
};

export default PerformanceService;
