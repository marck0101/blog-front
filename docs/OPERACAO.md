# Operação — Front (painel e blog)

Regras que não aparecem no código e que, se esquecidas, quebram algo em
produção. Vale para quem mexe no projeto (pessoa ou agente de IA). As regras
da API ficam em `node-express-mongodb/docs/OPERACAO.md`.

## Merges e deploys pendentes (07/12/2026)

Passo a passo do que ficou pronto entre 05 e 06/12 e espera o Marcos. Índice de todos os
repositórios: `C:\dev\saidas\MERGES-PENDENTES-2026-12-07.md`.

**Antes de tudo:** a API (blog-backend) sobe primeiro. O #74 (tabela no editor) depende do
sanitizador do blog-backend #90; sem ele, a tabela salva perde a formatação.

**Ordem dos PRs:** #74 → #75 → #76 → #77 → #78 → este runbook. Cada um tem CI verde sozinho, mas
todos mexem no topo do `CHANGELOG.md`.

**Caminho curto (recomendado):** o branch `trem/merges-2026-12-07` tem os 5 PRs mesclados nessa
ordem, com o CHANGELOG resolvido. Testes do trem: lint, 698 testes e build ok, em 06/12.

1. Olhe o preview do #77 na Vercel no **tema escuro**: um post e a página /sobre. O texto do post
   no escuro passa a usar os tons invertidos do `.prose` (era quase invisível em /sobre e
   /privacidade). Se não gostar, tire o #77 do trem (veja "Como desfazer").
2. `git fetch origin`; se a `main` andou desde 06/12, mescle a `main` no trem.
3. Abra um PR de `trem/merges-2026-12-07` para a `main` e mescle com **"Create a merge commit"**:
   os PRs #74 a #78 ficam marcados como mesclados.
4. Push na `main` publica o blog. Recarregue uma vez (arquivos antigos em cache) e confira a home,
   um post, /sobre no escuro e o editor de post com uma tabela.

**Variáveis que faltam:** só `VITE_GTM_ID` (#75), e **só depois** de montar e publicar o contêiner
do GTM (passo a passo na seção "Medição pelo GTM único"). Sem ela, o blog carrega GA4, Clarity e
Pixel direto, como hoje. Decisão pendente: qual contêiner é o "único" (o portfólio usa um, a LP
outro).

**O que muda no CI:** o #76 cria o job `e2e-publico` (20 testes com a API simulada). Ele roda em
todo PR a partir daí.

**Como desfazer:** `git revert -m 1 <commit do merge do trem>` e push, ou "Instant Rollback" na
Vercel e depois o revert. Para tirar um PR só (ex.: #77), `git revert -m 1 <merge do #77 dentro
do trem>`. Nenhum PR muda dado nem a API.

## Deploy

- Push na `main` publica sozinho (Vercel, projeto `blog-front`, domínio
  `blog.marck0101.com.br`). Faça `git fetch` antes: o projeto também recebe
  commits de outro computador.
- **Se o front passa a usar uma rota nova da API, a API sobe primeiro** e o
  push do front só depois que a rota responder em produção.
- Tela branca logo depois de um deploy = navegador com arquivos antigos;
  recarregar uma vez resolve (o `lazyPage` já tenta sozinho).
- `.env.production` (fora do git) aponta para a API de produção. Para testar
  o build contra a API local: `npx vite build --mode development`.
- **A CSP do `vercel.json` está valendo** (SEC-02, 17/11/2026). Script, vídeo,
  chat ou pixel de terceiro novo só funciona com o domínio incluído na política
  no mesmo commit; `api/csp.test.js` trava o resto. Script inline não passa:
  dado do prerender vai em bloco JSON. O que for bloqueado aparece em
  `GET /api/csp-report` (logado).

## SEO e conteúdo para IA

- Páginas públicas chegam prontas para robôs pelo `api/prerender.js` (home,
  posts, `/seasons`, cada season). Página pública nova precisa entrar no
  prerender e no `vercel.json`; senão robôs sem JavaScript veem uma página
  vazia.
- API fora do ar ou lenta: o prerender tenta a busca principal duas vezes
  (6 s e 14 s; `maxDuration` de 40 s no `vercel.json`) e, se falhar, responde
  **503** com `Retry-After: 60`, `no-store` e o HTML do app (o leitor não nota).
  Nunca 200 com o título da home. Contar nos logs da Vercel:
  `[prerender] api_indisponivel`.
- Schema FAQPage: só com o mesmo conteúdo que aparece **visível** na página
  (regra do Google). Hoje: home, `/seasons`, cada season e cada post, todos
  montados em `src/seo/site.js`.
- FAQ da home e de `/seasons` (OPS-01): a **fonte única é a API**
  (`GET /api/site/faq`, de `app/config/siteFaq.js` no backend). O prerender
  busca de lá e põe o FAQ no HTML e no schema FAQPage; a página lê do bloco
  `siteFaq` injetado (ou busca da API em navegação interna). `BLOG_FAQ` e
  `SEASONS_FAQ` em `src/seo/site.js` são só a **reserva** se a API cair ou
  responder fora do formato. Para mudar o texto: 1) edite `siteFaq.js` no
  backend; 2) copie para a reserva aqui; 3) atualize `FAQ_HASH` em
  `src/seo/site.test.js` e em `tests/site/faq.test.mjs` (backend) com o mesmo
  valor. Esquecer qualquer passo derruba um teste. Deploy: backend primeiro.
- `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, `/rss.xml` e
  `/indexnow-key.txt` são gerados pela API; o `vercel.json` só reescreve o
  endereço. Essas regras precisam ficar **antes** da regra final que manda
  tudo para o `index.html`.

## Medição pelo GTM único (`VITE_GTM_ID`)

Padrão do cofre: [[Medição e eventos]] (um contêiner GTM web para todos os sites, uma propriedade GA4, Clarity por site, Consent Mode v2 padrão negado).

- **Sem `VITE_GTM_ID` (hoje):** o blog carrega GA4, Clarity e Meta Pixel direto, depois do aceite. Nada muda.
- **Com `VITE_GTM_ID` válido (`GTM-XXXXXXX`):** GA4, Clarity e Pixel direto não carregam mais. Só entra `googletagmanager.com/gtm.js?id=...`, com as mesmas regras de antes: só depois de Aceitar, só em `blog.marck0101.com.br`, fora de `/admin` e `/cancelar-inscricao`, sem o navegador do autor (opt-out). ID fora do formato `GTM-[A-Z0-9]+` é tratado como ausente.
- **Consent Mode v2:** antes do `gtm.js`, `consent default` com `ad_storage`, `ad_user_data`, `ad_personalization` e `analytics_storage` negados. No aceite, `consent update` libera só `analytics_storage`; anúncios continuam negados (decisão do Marcos). Na recusa ou revogação, `update` nega de novo.
- **Eventos:** `trackEvent(nome, params)` e os Core Web Vitals vão ao `dataLayer` como `{ event: nome, ...params }` (mesmos nomes e parâmetros do `gtag('event')`). Eventos do primeiro render ficam em fila até o GTM carregar.
- **CSP:** `script-src` já permite `https://www.googletagmanager.com` e o `connect-src` já cobre Google Analytics e doubleclick; nada novo foi aberto. As tags do contêiner ainda precisam dos hosts que usam (Clarity e `connect.facebook.net` já estão liberados).

### Passo do Marcos (nesta ordem)

1. No contêiner GTM único, montar as tags: GA4 (propriedade 558294100, com gatilho de mudança de histórico para as rotas do React Router), Clarity do blog (`yv1fb9k675`, só no hostname do blog) e Meta Pixel (`1042435387262327`).
2. Tags com consentimento: GA4 e Clarity exigem `analytics_storage`; o Pixel exige `ad_storage`, que segue negado, então ele fica sem disparar por enquanto. Use "Exigir consentimento adicional" em todas as tags, e não só a verificação embutida. O `gtm.js` continua carregado depois de uma revogação ou ao entrar no `/admin`. Sem essa opção, o GA4 do contêiner mandaria pings sem cookie (modo avançado), e no modo direto nada sai.
3. Conferir no Preview do GTM e no Tag Assistant, com o banner aceito, e **publicar o contêiner**.
**O que muda em relação a hoje (decidir antes do passo 4):**
- **Meta Pixel:** hoje dispara depois do aceite. No GTM, fica parado enquanto o consentimento de anúncios seguir negado.
- **Clarity:** o blog cria a fila `window.clarity` depois do aceite, e `ai_source`, contexto da página e eventos entram nela. A tag do Clarity no contêiner precisa usar o snippet oficial, que reaproveita a fila (`c[a] = c[a] || ...`).
- **`page_view` por rota:** passa a depender do gatilho de mudança de histórico no contêiner.

4. Só depois, definir `VITE_GTM_ID` na Vercel (Production) e fazer novo deploy. Para voltar ao modo direto, apague a variável e refaça o deploy.

## Aceite único dos quatro sites (desligado até a decisão D2)

Um aceite de cookies só para `marck0101.com.br` (e `www`), `blog.`, `servicos.` e `lp.marck0101.com.br`. **Desligado por padrão**: sem a variável, cada site guarda a escolha como antes, na própria chave do `localStorage`. Os quatro precisam ser ligados **juntos** (mesmo dia, um deploy atrás do outro), senão quem aceitou num site ligado vê o banner antigo no outro.

| Site | Variável de build (Production) | Como ligar |
|---|---|---|
| blog-front | `VITE_CONSENT_SHARED=1` | Vercel > Settings > Environment Variables, novo deploy |
| catalog0101 | `NEXT_PUBLIC_CONSENT_SHARED=1` | Vercel > Settings > Environment Variables, novo deploy |
| personal-portfolio | `REACT_APP_CONSENT_SHARED=1` | Netlify > Site configuration > Environment variables, novo deploy |
| LP-marketing | `CONSENT_SHARED=1` | Netlify > Site configuration > Environment variables, novo deploy |

Qualquer outro valor (ou nenhum) = desligado. Para desligar, apague a variável e refaça o deploy.

**Cookie** `m0101_consent`, valor `v1|AAAA-MM-DD|a1d0`:
- `v1`: versão do formato. Versão desconhecida = sem resposta (o banner volta).
- `AAAA-MM-DD`: data da escolha (UTC). Mais de 180 dias, ou data no futuro = sem resposta.
- `a1`/`a0`: análise (GA4, Clarity) sim/não. `d1`/`d0`: anúncios, reservado. Na v1 os sites gravam sempre `d0` e ignoram `d1`.
- Atributos: `Domain=.marck0101.com.br; Path=/; Max-Age=15552000` (180 dias)`; SameSite=Lax; Secure` (em https). Fora de `*.marck0101.com.br` (localhost, prévias) o cookie fica só no host, sem `Domain`.
- Dois `m0101_consent` ao mesmo tempo (host e domínio): vale o mais recente; no empate, o "não".

**Com a variável ligada:**
- Sem cookie = sem resposta = "não": o banner aparece e nada de medição carrega.
- Recusar e Aceitar têm o mesmo peso visual. O texto do banner e a seção "Aceite único nos quatro endereços" da política são iguais nos quatro sites.
- Aceitar grava `a1d0` e libera só análise: `analytics_storage` granted, `ad_storage`, `ad_user_data` e `ad_personalization` denied. Nenhum site libera anúncio (o blog não carrega o Pixel da Meta; o site principal deixa de liberar `ad_*`).
- Recusar ou revogar ("Preferências de cookies" no rodapé, depois Recusar) grava `a0d0`, vale para os quatro e para a medição na página aberta.
- A chave antiga (`cookiesAccepted`, `cookieConsent`, `marck0101:consent:v1`, `marck0101:lp:consent:v1`) **não** vira aceite: quem só tem a chave antiga vê o banner de novo.
- `?notrack=1` (navegador do autor) continua vencendo o aceite.

A função (ler, gravar, revogar) é a mesma nos quatro repositórios, com os mesmos casos de teste: `blog-front/src/utils/consentimentoUnico.js`, `catalog0101/src/lib/consentimentoUnico.ts` (com a cópia ES5 do `<head>`), `personal-portfolio/src/utils/consentimentoUnico.js` + bloco ES5 no `public/index.html`, e `LP-marketing/js/consent.js` (bloco ES5). Mudou o formato? Mude nos quatro e suba para `v2`.

No blog: `consentShared()`, `analyticsAllowed()`, `adsAllowed()`, `consentAnswered()` e `saveConsentChoice()` em `src/utils/analytics.js`; banner em `src/components/CookieBanner`; seção da política em `PRIVACY_ACEITE_UNICO_HTML` (`src/seo/privacy.js`), só na página React: o `api/prerender.js` continua com o texto de hoje (troca junto com o #109, para não conflitar). Testes: `src/utils/consentimentoUnico.test.js` e `src/utils/analytics.consentUnico.test.jsx`.

## Padrões de interface do painel

- **Modo tutorial do painel** (Recursos do blog, global, **desligado por padrão**): desligado = menu clássico em 3 grupos (`ADMIN_MENU_CLASSICO`), sem "?", sem "Comece aqui" no menu e sem textos de apoio; ligado = o menu e a ajuda abaixo. Quem lê é `useAdminTutorial()` (`utils/features.js`); telas novas só mostram "?" e apoio sob essa condição. `/admin/comece-aqui` abre pelo endereço nos dois modos.
- **Menu em 4 grupos** (Conteúdo, Audiência, Resultados, Operação), mais "Comece aqui" no topo (só com o modo tutorial ligado). Rótulos, descrições de uma linha, rotas e os textos da ajuda "?" de cada tela (`components/Admin/PageHelp`) vivem num só lugar: `config/adminPages.js`. Tela nova do admin: adicione a entrada lá (menu, ajuda e "Comece aqui" seguem sozinhos) e o `<PageHelp page="chave" />` ao lado do H1.
- **Tabelas ordenam pelos cabeçalhos** (`components/SortableTh`), sem seletor
  "Ordenar por" repetindo a mesma função. **Listas em cards** (Posts,
  Comentários, Públicos, Lixeira) usam `components/SortSelect`. A escolha
  fica salva por tela com `hooks/useSortPreference`.
- **Carregamento usa skeleton** com o formato do conteúdo final
  (`components/Skeleton`: `Skeleton`, `Loading`, `SkeletonRows`,
  `SkeletonCards`, `SkeletonForm`). Não usar texto "Carregando...".
  `Skeleton` dentro de `<p>`/`<h2>` precisa de `as="span"`; dentro de
  `<tbody>`, use `SkeletonRows`.
- Melhoria de lista ou filtro feita numa tela vira componente comum e é
  aplicada nas outras onde fizer sentido.
- Celular (390px): a página não pode rolar para o lado. Grid com tabela
  dentro precisa de `grid-cols-1`; contêiner `overflow-x-auto` com texto
  `sr-only` dentro precisa de `relative`.

## Cockpit (`/admin/cockpit`)

- Página "Hoje": 6 tiles (receita do mês, prospecção, leituras, inscritos, automações,
  precisa de ação) lidos de `GET /api/cockpit/hoje`. Código: `pages/Admin/Cockpit.jsx`,
  textos e contas em `utils/cockpit.js`.
- Cada tile mostra "fonte · atualizado há X"; retrato com mais de 2x o esperado
  (`staleAfterSec` da API) fica acinzentado e escrito "desatualizado".
- Status sempre com texto e símbolo (✓ ▲ ✕ –), nunca só cor.
- Sub-navegação (`components/CockpitNav`): Hoje | Placar | Automações | Experimentos | Links.
- **Automações** (`/admin/cockpit/automacoes`, `pages/Admin/CockpitAutomacoes.jsx`): por rotina, status
  (OK, Rodando, Atrasada, Falhou, Nunca rodou), última execução e tabela das 10 últimas com duração.
  Destaque só em tinta, nota e tijolo (sem verde/amarelo/vermelho). Lê `GET /api/cockpit/automacoes`.
- **Placar** (`/admin/cockpit/placar`, `pages/Admin/CockpitPlacar.jsx`): 10 números da semana atual
  (segunda a domingo, Brasília), meta semanal editável (`PUT /api/cockpit/placar/metas`; campo vazio
  apaga a meta), status em texto (abaixo/na meta/acima) e as 13 semanas em tabela por número.
  Resumo da manhã no Telegram é do backend (variáveis `TELEGRAM_*` no OPERACAO.md de lá).
- **Experimentos** (`/admin/cockpit/experimentos`, `pages/Admin/CockpitExperiments.jsx`): colunas por
  status (empilham no celular), mudança de status por botões (nada depende de arrastar), formulário com
  sliders ICE (1 a 5) e nota calculada, "ideia" ordenada por ICE, "rodando" com dias restantes e amostra
  mínima, concluído com decisão e aprendizado. A API valida as regras (SISTEMA.md do backend, R-COCKPIT-06);
  o front só mostra a mensagem. Mapa de status espelhado em `utils/experiments.js`.
- **Links** (`/admin/cockpit/links`, `pages/Admin/CockpitLinks.jsx`): atalhos por grupo, abrem em nova aba
  com `rel="noopener noreferrer"`; só https (o front confere e a API recusa o resto).
- "Precisa de ação" mostra "Experimentos rodando: N passou do prazo" com link para o quadro.
- **Deploy: backend antes do front** (a rota `/api/cockpit/hoje` precisa existir).
  C4/C6 usam `/api/cockpit/experiments` e `/api/cockpit/links`.
  Regras e variáveis: SISTEMA.md seção 21 e OPERACAO.md do backend.

## Qualidade antes do push

- `npx eslint src` sem erros e `npx vite build --mode development` passando.
- Console do navegador limpo (erros, avisos, falhas de rede) nas telas
  mexidas, em desktop e em 390px.
- Ambiente local: o `.env` fixa a API em `localhost:3333` (o `npm run dev` da
  API, que exige 2º fator). Para testes automatizados com login, ver
  "Ambiente local" em `node-express-mongodb/docs/OPERACAO.md`.
