// Vite só para o e2e das rotas públicas (TEST-08): mesma configuração do app, mais a
// permissão para o host de produção. O navegador do teste resolve blog.marck0101.com.br
// para 127.0.0.1 (ver playwright.publico.config.js) e o Vite, por padrão, recusa hosts
// que não conhece (allowedHosts). Nada do código do app muda.
import { mergeConfig } from "vite";
import base from "../vite.config.js";
import { PUBLICO } from "./config.mjs";

export default mergeConfig(base, {
  server: { port: PUBLICO.frontPort, strictPort: true, allowedHosts: [PUBLICO.host] },
});
