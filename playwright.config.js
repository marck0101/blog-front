import { defineConfig, devices } from "@playwright/test";
import { E2E } from "./e2e/config.mjs";

// Ponta a ponta (TEST-08): painel real (Vite) contra o backend real com banco em
// memória (e2e/servidor.mjs). Local e opcional: npm run test:e2e
// Precisa do blog-backend na pasta irmã (ou BACKEND_DIR) com npm install feito.
export default defineConfig({
  testDir: "e2e",
  testIgnore: "publico/**", // rotas públicas: playwright.publico.config.js (API simulada)
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: E2E.frontUrl,
    // Mesmo fuso e idioma do autor: a data mínima do agendamento depende do fuso
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node e2e/servidor.mjs",
      url: `${E2E.controlUrl}/pronto`,
      reuseExistingServer: false,
      timeout: 180_000, // a primeira execução baixa o binário do MongoDB
      stdout: "pipe",
    },
    {
      command: `npx vite --port ${E2E.frontPort} --strictPort`,
      url: E2E.frontUrl,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { VITE_API_URL: E2E.apiUrl },
    },
  ],
});
