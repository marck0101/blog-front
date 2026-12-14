import api from "./api";

// Como a newsletter sai (backend app/routes/newsletter.routes.js, só admin)
// { mode: "post" | "semanal", digestSubject, digestWeekday (0 = domingo), digestLinks (2 ou 3) }
const NewsletterService = {
  async getSettings() {
    const { data } = await api.get("/newsletter/settings");
    return data;
  },

  async saveSettings(changes) {
    const { data } = await api.patch("/newsletter/settings", changes);
    return data;
  },
};

export default NewsletterService;
