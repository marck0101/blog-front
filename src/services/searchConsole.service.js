import api from "./api";

const safeId = (id) => encodeURIComponent(String(id ?? "").trim());

// Conferência dos posts no Search Console (backend app/routes/blogposts.routes.js)
const SearchConsoleService = {
  // Publicados, fora da lixeira, ainda não conferidos (mais recentes primeiro)
  // { total, posts: [{ _id, title, slug, category, cluster, publishedAt, contentUpdatedAt, searchConsoleConferidoEm }] }
  async pendentes() {
    const { data } = await api.get("/posts/search-console/pendentes");
    return data;
  },

  // Todos os publicados com estado/datas + não indexados há mais de 7 dias com sugestões + dados da última rodada
  // { total, posts: [{ ..., searchConsole: { estado, ultimaChecagemEm, lastCrawlTime, conferidoOrigem, erro } }],
  //   naoIndexados7Dias: [{ _id, title, slug, primeiraVezNaoIndexadoEm, estado, sugestoes: [{ origem: { title, slug }, ancora }] }],
  //   execucao: { configurado, limitePorLote, ultimaExecucaoEm, ultimoResumo, cotaEsgotadaEm } }
  async status() {
    const { data } = await api.get("/posts/search-console/status");
    return data;
  },

  // Roda o próximo lote de inspeções (mesmo teto e tempo do cron). { status, checked, indexed, notIndexed, errors, cotaEsgotada, restantes }
  async conferirAgora() {
    const { data } = await api.post("/posts/search-console/conferir-agora", {}, { timeout: 65000 });
    return data;
  },

  // conferido=false devolve o post para a lista. Retorna { _id, slug, searchConsoleConferidoEm }
  async marcar(id, conferido = true) {
    const { data } = await api.patch(`/posts/${safeId(id)}/search-console`, { conferido });
    return data;
  },
};

export default SearchConsoleService;
