// Índice dos temas (clusters) do blog, para links que não esperam a API:
// rodapé do React e noscript do api/prerender.js. Slug e título iguais aos de
// blog-backend/app/config/clusters.js; o teste confere com clusterServices.js.
export const TEMAS = [
  { slug: "trafego-pago-medido", title: "Tráfego pago medido" },
  { slug: "site-rapido-e-encontravel", title: "Site rápido, seguro e encontrável" },
  { slug: "dashboards-e-bi", title: "Dashboards e BI de marketing" },
  { slug: "seguranca-na-diretoria", title: "Segurança é pauta de diretoria" },
  { slug: "engenharia-no-marketing", title: "Engenharia no marketing" },
];

export const temaUrl = (slug) => `/temas/${slug}`;
export const PRE_DIAGNOSTICO_LINK = { label: "Pré-diagnóstico gratuito do seu site", to: "/pre-diagnostico" };
