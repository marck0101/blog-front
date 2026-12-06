// Dados simulados da API pública (TEST-08). Os formatos são os que os serviços do app
// esperam: src/services/{posts,seasons,clusters,comments,subscriber,site}.service.js.
export const CATEGORIAS = [
  { slug: "tecnologia", label: "Tecnologia" },
  { slug: "negocios", label: "Negócios" },
];

const base = {
  published: true,
  status: "published",
  publishedAt: "2026-11-10T12:00:00.000Z",
  contentUpdatedAt: "2026-11-10T12:00:00.000Z",
  coverImage: "",
  readingMinutes: 4,
  tags: [],
};

export const POST = {
  ...base,
  _id: "a1b2c3d4e5f6a1b2c3d4e5f6",
  slug: "como-medir-o-que-importa",
  title: "Como medir o que importa no marketing",
  excerpt: "Um guia curto para escolher poucas métricas e agir sobre elas.",
  directAnswer: "Meça poucas métricas ligadas a uma decisão.",
  category: "negocios",
  season: "season-um",
  cluster: "medicao",
  content: "<h2>Comece pela decisão</h2><p>Texto do artigo de teste sobre medição.</p><h2>Depois, o número</h2><p>Mais um parágrafo.</p>",
};

export const POST_2 = {
  ...base,
  _id: "b1b2c3d4e5f6a1b2c3d4e5f6",
  slug: "segundo-episodio",
  title: "Segundo episódio da season",
  excerpt: "Continuação do primeiro episódio.",
  category: "tecnologia",
  season: "season-um",
  cluster: "medicao",
  content: "<p>Conteúdo do segundo episódio.</p>",
};

export const SEASON = {
  slug: "season-um",
  title: "Season Um: medir para decidir",
  description: "Uma série de artigos sobre medição.",
  episodes: 2,
  coverImage: "",
  firstSlug: POST.slug,
  lastPublishedAt: POST_2.publishedAt,
};

export const CLUSTER = { slug: "medicao", title: "Medição e dados", description: "Como medir resultados sem se perder em métricas.", season: "season-um" };

export const POST_ACHADO_NA_BUSCA = { ...base, _id: "c1b2c3d4e5f6a1b2c3d4e5f6", slug: "guia-de-seo", title: "Guia de SEO para iniciantes", excerpt: "O básico de SEO.", category: "tecnologia", content: "<p>SEO.</p>" };

export const LEITOR = { name: "Leitora Teste", picture: "" };
