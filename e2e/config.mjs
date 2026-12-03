// Portas e credenciais do e2e (TEST-08). Nada disso existe fora do teste local.
// Portas próprias: o e2e roda mesmo com o "npm run dev" (5173/3333) aberto.
const apiPort = 3334;
const controlPort = 3335;
const frontPort = 5174;

export const E2E = {
  apiPort,
  controlPort,
  frontPort,
  apiUrl: `http://localhost:${apiPort}/api`,
  controlUrl: `http://127.0.0.1:${controlPort}`,
  frontUrl: `http://localhost:${frontPort}`,
  cronSecret: "cron-do-e2e",
  email: "admin@e2e.test",
  password: "senha-do-e2e-123",
};
