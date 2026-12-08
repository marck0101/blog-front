import api from "./api";

// Recursos do blog (backend app/routes/settings.routes.js)
const SettingsService = {
  async getFeatures() {
    const { data } = await api.get("/settings/features/admin");
    return data;
  },

  async setFeature(name, on) {
    const { data } = await api.patch("/settings/features", { [name]: on });
    return data;
  },

  // Texto da caixa de inscrição do meio do post ({ promessa, isca, iscaUrl })
  async setNewsletterBox(box) {
    const { data } = await api.patch("/settings/newsletter-box", box);
    return data;
  },
};

export default SettingsService;
