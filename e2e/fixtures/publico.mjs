import { test as base, expect } from "@playwright/test";
import { PUBLICO } from "../config.mjs";
import { CATEGORIAS, CLUSTER, LEITOR, POST, POST_2, POST_ACHADO_NA_BUSCA, SEASON } from "./dados.mjs";
import { medicaoDe } from "./terceiros.mjs";

const json = (route, body, status = 200) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

// Capas geradas (GeneratedCover) vêm do domínio da API de produção; aqui viram um PNG de 1x1
const API_PROPRIA = "api.blog.marck0101.com.br";
const PNG_1X1 = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

const listagem = (posts) => ({ posts, total: posts.length, page: 1, totalPages: 1 });

/**
 * Fixture do e2e das rotas públicas:
 * - `api`: toda chamada a /api/* é respondida aqui (nada chega a um backend). Guarda o que o
 *   app mandou (`api.chamadas`) e o que ficou sem resposta combinada (`api.semMock`, deve ser vazio).
 * - `externos`: toda requisição para fora do host do app é bloqueada (nunca sai para a internet) e
 *   registrada com a ferramenta de medição correspondente, quando houver. As imagens da API de
 *   produção (capas geradas) são respondidas com um PNG e listadas à parte em `proprios`.
 */
export const test = base.extend({
  api: [async ({ page }, use) => {
    const api = {
      chamadas: [],
      semMock: [],
      leitor: LEITOR, // /comments/me; null = leitor sem login
      respostas: {}, // "METODO /caminho" → { status, body } para sobrescrever uma resposta
      doMetodo: (metodo, caminho) => api.chamadas.filter((c) => c.metodo === metodo && c.caminho === caminho),
    };

    await page.route(
      (url) => url.host === PUBLICO.host + `:${PUBLICO.frontPort}` && url.pathname.startsWith("/api/"),
      (route) => {
        const req = route.request();
        const url = new URL(req.url());
        const caminho = url.pathname.replace(/^\/api/, "");
        const metodo = req.method();
        const chamada = { metodo, caminho, query: Object.fromEntries(url.searchParams), corpo: req.postDataJSON?.() ?? null };
        api.chamadas.push(chamada);

        const custom = api.respostas[`${metodo} ${caminho}`];
        if (custom) return json(route, custom.body, custom.status ?? 200);

        const q = chamada.query;
        if (metodo === "GET") {
          if (caminho === "/categories") return json(route, CATEGORIAS);
          if (caminho === "/seasons") return json(route, [SEASON]);
          if (caminho === `/seasons/${SEASON.slug}`) return json(route, { season: SEASON, posts: [POST, POST_2] });
          if (caminho === "/clusters") return json(route, [CLUSTER]);
          if (caminho === `/clusters/${CLUSTER.slug}`) return json(route, { cluster: CLUSTER, pillar: POST, posts: [POST_2] });
          if (caminho === `/posts/season/${SEASON.slug}`) return json(route, { season: SEASON, posts: [POST, POST_2] });
          if (caminho === "/posts/pinned") return json(route, [POST]);
          if (caminho === "/posts/highlights") return json(route, []);
          if (caminho === "/posts/published") {
            if (q.search) {
              return json(route, listagem([POST, POST_2, POST_ACHADO_NA_BUSCA].filter((p) => p.title.toLowerCase().includes(q.search.toLowerCase()))));
            }
            return json(route, listagem([POST_2, POST_ACHADO_NA_BUSCA]));
          }
          if (caminho === `/posts/slug/${POST.slug}`) return json(route, POST);
          if (caminho === `/posts/slug/${POST_2.slug}`) return json(route, POST_2);
          if (caminho.startsWith("/posts/slug/")) return json(route, null);
          if (/^\/posts\/public\/[^/]+\/related$/.test(caminho)) return json(route, [POST_2]);
          if (caminho === "/experiments/ativos") return json(route, []); // nenhum teste A/B no ar
          if (caminho === "/settings/features") return json(route, {}); // vazio = padrões do app (tudo ligado)
          if (caminho === "/site/faq") return json(route, { blog: [], seasons: [] });
          if (caminho === "/comments/me") return json(route, { enabled: true, reader: api.leitor });
          if (/^\/comments\/post\/[^/]+$/.test(caminho)) return json(route, { comments: [] });
        }
        if (metodo === "POST") {
          if (/^\/posts\/public\/[^/]+\/engage$/.test(caminho)) return json(route, { ok: true });
          if (/^\/comments\/post\/[^/]+$/.test(caminho)) {
            return json(route, { id: "cm1", name: LEITOR.name, picture: "", body: chamada.corpo?.body, status: "pending", parent: null, createdAt: new Date().toISOString() }, 201);
          }
          if (caminho === "/subscribers") return json(route, { ok: true }, 201);
          if (caminho === "/leads/pre-diagnostico") return json(route, { ok: true, message: "Pedido recebido." }, 201);
        }
        api.semMock.push(`${metodo} ${caminho}`);
        return json(route, { error: "sem mock no e2e" }, 404);
      },
    );
    await use(api);
  }, { auto: true }],

  externos: [async ({ context }, use) => {
    const externos = { proprios: [], requisicoes: [], hosts: () => externos.requisicoes.map((r) => r.host) };
    // Medição registrada pelo nome da ferramenta; para as outras, só o host
    externos.medicao = () => [...new Set(externos.requisicoes.map((r) => r.medicao).filter(Boolean))].sort();

    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (["data:", "blob:", "about:"].includes(url.protocol) || url.host === `${PUBLICO.host}:${PUBLICO.frontPort}`) {
        return route.fallback();
      }
      if (url.host === API_PROPRIA) {
        externos.proprios.push(route.request().url());
        return route.fulfill({ status: 200, contentType: "image/png", body: PNG_1X1 });
      }
      externos.requisicoes.push({ host: url.host, url: route.request().url(), medicao: medicaoDe(url.hostname) });
      // Script vazio: o app segue sem erro e nada chega ao terceiro
      return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
    });
    await use(externos);
  }, { auto: true }],
});

export { expect };
