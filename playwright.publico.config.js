import { defineConfig, devices } from "@playwright/test";
import { PUBLICO } from "./e2e/config.mjs";

// Ponta a ponta das rotas públicas do blog (TEST-08), com a API 100% simulada
// (page.route em e2e/fixtures). Não precisa de backend, banco nem rede: roda no CI.
//
// O app só liga GA4/Clarity/Pixel quando window.location.hostname é o domínio de produção.
// Em vez de mexer no app, o Chromium recebe uma regra de DNS que aponta esse nome para
// 127.0.0.1, e o Vite local responde por ele. Qualquer outro host externo é bloqueado e
// registrado pelo fixture (e2e/fixtures/publico.mjs).
export default defineConfig({
  testDir: "e2e/publico",
  timeout: 30_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: PUBLICO.frontUrl,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    launchOptions: { args: [`--host-resolver-rules=MAP ${PUBLICO.host} 127.0.0.1`] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npx vite --config e2e/vite.publico.config.mjs",
    url: `http://127.0.0.1:${PUBLICO.frontPort}`,
    reuseExistingServer: false,
    timeout: 120_000,
    // API no mesmo host (/api): o page.route atende e não há CORS nem rede
    env: { VITE_API_URL: "/api" },
  },
});
