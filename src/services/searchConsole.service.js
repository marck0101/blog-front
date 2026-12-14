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

  // conferido=false devolve o post para a lista. Retorna { _id, slug, searchConsoleConferidoEm }
  async marcar(id, conferido = true) {
    const { data } = await api.patch(`/posts/${safeId(id)}/search-console`, { conferido });
    return data;
  },
};

export default SearchConsoleService;
