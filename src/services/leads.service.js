import api from "./api";

// Pedidos por formulário público (backend app/routes/lead.routes.js, seção 28 do SISTEMA.md)
const LeadsService = {
  // { negocio, cidade, contato, mensagem?, source?, website? } → { ok, message } (201)
  async preDiagnostico(payload) {
    const { data } = await api.post("/leads/pre-diagnostico", payload);
    return data;
  },
};

export default LeadsService;
