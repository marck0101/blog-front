# blog-front

Site público do blog [marck0101](https://blog.marck0101.com.br) e o painel administrativo
(`/admin`). A API está no repositório **blog-backend**.

| | |
|---|---|
| Stack | React 19 · Vite 7 · Tailwind 3 · TipTap (editor) · React Router 7 |
| Produção | Vercel · `https://blog.marck0101.com.br` |
| Pré-renderização | `api/prerender.js` (função da Vercel): HTML com o conteúdo para buscadores e redes sociais |
| Análises | GA4, Microsoft Clarity, Meta Pixel (só no domínio de produção, fora do `/admin` e de `/cancelar-inscricao`) |

## Documentação

As regras de negócio, os dashboards, a segurança e as **convenções do código** estão no
blog-backend: **`docs/SISTEMA.md`** (convenções na seção 18) e **`docs/BACKLOG.md`**
(melhorias planejadas). Elas valem para os dois repositórios.

Específicos do front, neste repositório:

- **[docs/OPERACAO.md](docs/OPERACAO.md)**: deploy, SEO e conteúdo para IA, padrões de
  interface do painel e o que conferir antes do push. Leia antes de subir código.
- **[docs/BACKLOG.md](docs/BACKLOG.md)**: pendências do front (pré-render de `/privacidade`,
  `noindex` sem JavaScript, selects do "Desempenho por conteúdo", FAQ em uma fonte só).

## Rodar localmente

Pré-requisitos: Node 22+ e o blog-backend rodando (`http://localhost:3333`).

```powershell
npm install
copy .env.example .env    # VITE_API_URL=http://localhost:3333/api
npm run dev               # http://localhost:5173 (painel em /admin)
```

## Testes e qualidade

```powershell
npm test              # Vitest + jsdom + Testing Library (o mesmo que a CI)
npm run test:watch    # roda de novo a cada alteração
npm run lint          # ESLint: zero erros e zero avisos (a CI barra o PR se aparecer algum)
npm run build         # build de produção em dist/
```

### Ponta a ponta (opcional, só local)

```powershell
npx playwright install chromium   # uma vez por PC
npm run test:e2e                  # Playwright: painel + backend de verdade
```

`e2e/agendamento.spec.js` faz o caminho inteiro de um post agendado: login → criar e
agendar no editor → a data chega → rotina diária (`/api/cron/daily`) → post no ar →
aviso por email pendente no Dashboard e em Envios.

- Sobe sozinho o backend (`e2e/servidor.mjs`) com **MongoDB em memória** (nunca DEV nem
  PROD), sem email, LinkedIn, Firebase nem Google, e o Vite na 5174. Portas próprias
  (API 3334, controle 3335): roda com o `npm run dev` aberto.
- Precisa do `blog-backend` na pasta irmã com `npm install` feito. Em worktree, aponte:
  `$env:BACKEND_DIR="C:\devloglog-backend"; npm run test:e2e`.
- Não roda na CI (precisa dos dois repositórios). Falhou? `npx playwright show-trace`
  no `trace.zip` que ele indica.

### Ponta a ponta das rotas públicas (API simulada, roda na CI)

```powershell
npx playwright install chromium   # uma vez por PC
npm run test:e2e:publico          # home, post, season, tema, busca, comentário, newsletter, cookies
```

`e2e/publico/*.spec.js` com a API 100% simulada por `page.route` (`e2e/fixtures/`): sem
backend, banco nem rede (~40 s). Qualquer requisição para fora do host do app (Firebase,
GA4, Clarity, Pixel...) é bloqueada e registrada.

- **Host de produção sem tocar na produção:** GA4, Clarity e Pixel só ligam em
  `blog.marck0101.com.br` (`PROD_HOSTS` em `src/utils/analytics.js`). O Chromium do teste
  recebe `--host-resolver-rules=MAP blog.marck0101.com.br 127.0.0.1` e o Vite local
  (porta 5175, `e2e/vite.publico.config.mjs` libera o host) responde por esse nome. O
  código do app não muda.
- Cookies: antes de responder, ao recusar e no `/admin`, nenhuma requisição de
  googletagmanager, google-analytics, clarity.ms ou connect.facebook.net; ao aceitar, as
  três ferramentas são pedidas. O `gtag.js` real é trocado por um script vazio, então o
  `google-analytics.com` (que só o `gtag.js` real chamaria) não aparece nem ao aceitar.
- O `npm run test:e2e` (backend real) ignora esta pasta.

## Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `VITE_API_URL` | Endereço da API, com `/api` no final |
| `VITE_FIREBASE_*` | Firebase Storage (envio de imagens pelo painel) |
| `PRERENDER_API_URL` | Só na Vercel (opcional): API usada pela pré-renderização. Padrão: produção |
| `PRERENDER_SHELL_ORIGIN` | Só na Vercel (opcional): de onde a pré-renderização busca o `index.html`. Padrão: o próprio site |

Variáveis `VITE_*` entram no código que vai para o navegador: **nunca coloque segredo nelas**.

## Experimentos no site (GA4)

`useExperiment(alvo)` (`src/hooks/useExperiment.js`) sorteia a variante de texto de um espaço do site (hoje só `pre-diagnostico-cta`, no `PreDiagnosticoCard`) a partir de `GET /api/experiments/ativos`. Só depois do consentimento (`cookiesAccepted === "all"`): sem ele, mostra o texto padrão, não grava nada e não envia evento. A escolha fica em `localStorage` (`exp:<chave>`); ao revogar o consentimento, as escolhas são apagadas e volta o texto padrão.

Eventos no GA4: `experiment_impression` (1 por página e experimento) e o evento de clique do espaço (`pre_diagnostico_card_click`), ambos com `experiment_id` (chave do experimento) e `variant_id` (chave da variante).

**Configuração única no GA4:** Administrador > Definições personalizadas > Dimensões personalizadas > Criar dimensão personalizada, escopo **Evento**, uma para `experiment_id` e outra para `variant_id` (parâmetro do evento com o mesmo nome). Sem isso os eventos chegam, mas os relatórios não conseguem separar por variante. Para medir conversão, marque `pre_diagnostico_card_click` como evento-chave e compare por `variant_id` numa exploração.

## Onde fica cada coisa

```
src/
  pages/Blog/       páginas públicas (home, post, seasons, favoritos, cancelar inscrição)
  pages/Admin/      telas do painel (posts, calendário, envios, assinantes, métricas…)
  components/       componentes (editor, ConfirmDialog, ToastProvider, AuthProvider, SEO…)
  hooks/            useToast (aviso de resultado), useSEO, usePageSize, useViewMode, useExperiment (sorteio de variante)
  context/          objetos de contexto: sessão do admin (authContext) e aviso (toastContext)
  services/         chamadas à API, uma por recurso (posts.service.js…)
  utils/            regras de tela: status do post, HTML seguro, erro da API, análises
  seo/              textos e dados estruturados do site
  routes/           rotas (páginas secundárias e o painel carregam sob demanda)
api/prerender.js    pré-renderização na Vercel
vercel.json         cabeçalhos de segurança, CSP, redirecionamentos e reescritas
```

### Padrões do código

- **Aviso de resultado** (salvou, excluiu, erro): `useToast()`. Nunca `alert()`.
- **Confirmação**: `<ConfirmDialog>`. Nunca `window.confirm()`.
- **Erro da API**: `errorText(err) || "texto padrão da tela"` (`src/utils/apiError.js`).
- **HTML de post/envio na tela**: sempre `safeHtml(...)` (`src/utils/safeHtml.js`).
- **Dados do prerender**: `readBlock(id)` / `prerendered(key)` (`src/utils/prerendered.js`).
- **Dados da API numa tela**: guarde junto **de qual busca** eles vieram e derive o
  "carregando" disso (`loading = dados.key !== buscaAtual`), em vez de um `setLoading(true)`
  dentro do `useEffect`. Evita render a mais e resposta atrasada sobrescrevendo a atual.
  Exemplos: `BlogHome` (lista), `Post` (post), `Dashboard` (heatmap).
- **Valor que vem das props ou do armazenamento**: calcule no `useState(() => …)` ou ajuste
  durante o render; não copie com `useEffect`. Exemplos: `CookieBanner`, `DateRangePicker`.
- **Contexto**: o objeto (`createContext`) fica em `src/context/`, o componente
  Provider em `src/components/` — senão o recarregamento do Vite (Fast Refresh) quebra.

## Deploy

Push na `main` → a Vercel publica. A CI (GitHub Actions) roda testes, build, lint e
auditoria de dependências em todo push e PR. Quando uma mudança depende de outra no
backend, a ordem de deploy vem anotada na tarefa do `docs/BACKLOG.md`.
