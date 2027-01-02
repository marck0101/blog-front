// Confere, no site publicado, se toda URL do sitemap responde 200 e se endereço inventado
// responde 404 de verdade (sem soft 404). Só lê. Sai com código 1 se algo falhar.
//
//   npm run conferir:sitemap                      (produção)
//   npm run conferir:sitemap -- http://localhost:3000
import { pathToFileURL } from "node:url";

const PRODUCAO = "https://blog.marck0101.com.br";

// Um formato de cada rota com slug, mais um caminho fora do app
export const ROTAS_INVENTADAS = [
  "/blog/rota-inventada-teste-404",
  "/temas/tema-inventado-teste-404",
  "/seasons/season-inventada-teste-404",
  "/rota-inventada-teste-404",
];

const SIMULTANEAS = 4;
const TIMEOUT_MS = 45_000;

// "audit" no nome: o backend não conta esta visita como leitura (BOT_UA)
const buscarNaRede = (url) =>
  fetch(url, {
    headers: { "user-agent": "marck0101-audit/1.0" },
    redirect: "manual", // redirecionamento no sitemap também é erro
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

async function locs(url, buscar) {
  const res = await buscar(url);
  if (res.status !== 200) throw new Error(`${url} respondeu ${res.status}`);
  return [...(await res.text()).matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
}

// O sitemap aponta sempre para produção; em outro endereço, troca só a origem
const naBase = (url, base) => new URL(new URL(url).pathname, base).href;

export async function lerSitemap(base, buscar = buscarNaRede) {
  const urls = [];
  for (const url of await locs(new URL("/sitemap.xml", base).href, buscar)) {
    if (url.endsWith(".xml")) urls.push(...(await locs(naBase(url, base), buscar)));
    else urls.push(url);
  }
  if (!urls.length) throw new Error("sitemap vazio");
  return [...new Set(urls.map((url) => naBase(url, base)))];
}

export async function conferir(base, buscar = buscarNaRede) {
  const alvos = [
    ...(await lerSitemap(base, buscar)).map((url) => ({ url, esperado: 200 })),
    ...ROTAS_INVENTADAS.map((path) => ({ url: new URL(path, base).href, esperado: 404 })),
  ];
  const linhas = new Array(alvos.length);
  let proximo = 0;
  const trabalhar = async () => {
    while (proximo < alvos.length) {
      const i = proximo++;
      const alvo = alvos[i];
      try {
        const { status } = await buscar(alvo.url);
        linhas[i] = { ...alvo, status, ok: status === alvo.esperado };
      } catch (err) {
        linhas[i] = { ...alvo, status: err.name, ok: false };
      }
    }
  };
  await Promise.all(Array.from({ length: SIMULTANEAS }, trabalhar));
  return { linhas, falhas: linhas.filter((l) => !l.ok) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { linhas, falhas } = await conferir(process.argv[2] || PRODUCAO);
  for (const l of linhas) console.log(`${l.ok ? "ok   " : "FALHA"} ${l.status} (esperado ${l.esperado}) ${l.url}`);
  console.log(`\n${linhas.length - falhas.length} de ${linhas.length} certas`);
  process.exitCode = falhas.length ? 1 : 0;
}
