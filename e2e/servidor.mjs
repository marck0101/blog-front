// Backend de verdade para o teste de ponta a ponta (TEST-08), com banco em memória.
// O Playwright sobe este script sozinho (playwright.config.js): ninguém roda à mão.
//
// - Código do backend: pasta irmã ../blog-backend, ou BACKEND_DIR (com node_modules instalado)
// - Banco: MongoDB em memória, criado e apagado a cada execução. Nunca DEV nem PROD.
// - Nada sai para fora: sem email, LinkedIn, Firebase, Google, Telegram.
// - Login sem 2º fator (SKIP_2FA, que o backend só aceita em desenvolvimento)
//
// Porta de controle (só 127.0.0.1, só existe aqui): o teste pede para "o dia chegar"
// sem esperar até amanhã às 9h.
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { E2E } from "./config.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(process.env.BACKEND_DIR || path.join(here, "../../blog-backend"));
if (!existsSync(path.join(backendDir, "app/app.js")) || !existsSync(path.join(backendDir, "node_modules"))) {
  console.error(`[e2e] Backend não encontrado (ou sem npm install) em ${backendDir}. Use BACKEND_DIR=<pasta do blog-backend>.`);
  process.exit(1);
}
const require = createRequire(path.join(backendDir, "package.json"));

const { MongoMemoryServer } = require("mongodb-memory-server");
const mongo = await MongoMemoryServer.create();
const uri = mongo.getUri("blog_e2e");

// Antes de qualquer require da app. O .env do backend não é lido (sem dotenv aqui).
Object.assign(process.env, {
  NODE_ENV: "development",
  SKIP_2FA: "true",
  MONGO_URI_DEV: uri,
  MONGO_URI_PROD: "",
  JWT_SECRET: "segredo-do-e2e-".repeat(4),
  MFA_SECRET_KEY: "",
  TRACKING_SECRET: "",
  CRON_SECRET: E2E.cronSecret,
  CORS_DEV: E2E.frontUrl,
  GMAIL_USER: "",
  GMAIL_APP_PASSWORD: "",
  ADMIN_EMAIL: "",
  LINKEDIN_CLIENT_ID: "",
  LINKEDIN_CLIENT_SECRET: "",
  LINKEDIN_REDIRECT_URI: "",
  FIREBASE_SERVICE_ACCOUNT_JSON: "",
  TELEGRAM_BOT_TOKEN: "",
  TELEGRAM_CHAT_ID: "",
  GOOGLE_SERVICE_ACCOUNT_JSON: "",
  GOOGLE_SERVICE_ACCOUNT_FILE: "",
  GA4_PROPERTY_ID: "",
  GSC_SITE_URL: "",
  PAGESPEED_API_KEY: "",
  INDEXNOW_KEY: "",
});
delete process.env.VERCEL;

// Rede bloqueada: o que tentar sair (IndexNow, Google...) falha na hora, como nos testes da API
globalThis.fetch = () => Promise.reject(new Error("Rede bloqueada no e2e"));

// O painel do e2e roda em outra porta (o dev normal fica livre na 5173): a lista de
// origens é a mesma instância que o CORS e a checagem de CSRF usam
require(path.join(backendDir, "app/config/origins")).push(E2E.frontUrl);

const app = require(path.join(backendDir, "app/app"));
const connectDB = require(path.join(backendDir, "app/config/db.config"));
const bcrypt = require("bcryptjs");
const User = require(path.join(backendDir, "app/models/user.model"));
const BlogPost = require(path.join(backendDir, "app/models/blogpost.model"));

await connectDB();
await User.create({
  name: "Admin E2E",
  email: E2E.email,
  password: await bcrypt.hash(E2E.password, 4),
  role: "admin",
});

const api = app.listen(E2E.apiPort, "localhost");

const routes = {
  "GET /pronto": async () => ({ ok: true }),
  // Simula a chegada da data: agendados passam a vencer agora (a rotina das 9h publica os vencidos)
  "POST /vencer-agendados": async () => {
    const r = await BlogPost.updateMany({ status: "planned", deletedAt: null }, { plannedAt: new Date(Date.now() - 60_000) });
    return { vencidos: r.modifiedCount };
  },
};

const control = http.createServer(async (req, res) => {
  const handler = routes[`${req.method} ${req.url}`];
  try {
    const body = handler ? await handler() : { error: "rota desconhecida" };
    res.writeHead(handler ? 200 : 404, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  } catch (err) {
    res.writeHead(500, { "Content-Type": "application/json" }).end(JSON.stringify({ error: err.message }));
  }
});
control.listen(E2E.controlPort, "127.0.0.1");
console.log(`[e2e] API em ${E2E.apiUrl}, banco em memória, controle na ${E2E.controlPort}`);

const stop = async () => {
  api.close();
  control.close();
  await require("mongoose").disconnect();
  await mongo.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
