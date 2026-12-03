import api from "./api";

const safeId = (id) => encodeURIComponent(String(id ?? "").trim());

// Enquete anônima de 1 clique (backend app/routes/poll.routes.js)
const PollsService = {
  /* ================= LEITOR ================= */

  // { key, question, options: [{ id, label }], total, percentages: { [id]: % } | null }
  async get(key) {
    const { data } = await api.get(`/polls/${safeId(key)}`, { cacheable: true });
    return data;
  },

  // Mesmo formato do get + { voted: id }. 429 = voto demais em pouco tempo
  async vote(key, optionId) {
    const { data } = await api.post(`/polls/${safeId(key)}/vote`, { optionId });
    return data;
  },

  /* ================= PAINEL ================= */

  // { polls: [{ _id, key, question, active, total, options: [{ id, label, count, percent }] }], minTotalForPercent }
  async adminList() {
    const { data } = await api.get("/polls/admin");
    return data;
  },

  // { key, question, options: ["texto", ...], active }
  async create(payload) {
    const { data } = await api.post("/polls/admin", payload);
    return data;
  },

  // { question, options: ["texto", ...], active }
  async update(id, payload) {
    const { data } = await api.patch(`/polls/admin/${safeId(id)}`, payload);
    return data;
  },

  async remove(id) {
    await api.delete(`/polls/admin/${safeId(id)}`);
  },
};

export default PollsService;
