// Ferramentas de terceiros que o app só pode chamar depois do "Aceitar" (src/utils/analytics.js).
// Cada uma tem o domínio que o app usa de verdade.
export const TERCEIROS = {
  googletagmanager: /(^|\.)googletagmanager\.com$/,
  "google-analytics": /(^|\.)google-analytics\.com$/,
  clarity: /(^|\.)clarity\.ms$/,
  facebook: /(^|\.)connect\.facebook\.net$/,
};

/** Qual ferramenta de medição é este host (ou null) */
export function medicaoDe(host) {
  return Object.keys(TERCEIROS).find((nome) => TERCEIROS[nome].test(host)) ?? null;
}
