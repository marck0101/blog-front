# Backlog — Front (painel e blog)

Pendências conhecidas do front, com o contexto de cada uma. O backlog da API
fica em `node-express-mongodb/docs/BACKLOG.md`; o de SEO/GEO editorial, na
planilha "Plano ICE - SEO e GEO blog.marck0101.com.br" (Google Drive).

Ao resolver um item, apague-o daqui no mesmo commit da correção.

Prioridade: **alta** (afeta usuário ou dado agora) · **média** (melhora real,
sem urgência) · **baixa** (higiene, monitorar).

---

## Baixa — `/sugestoes` fora do sitemap e sem pré-render

A página da caixinha de sugestões é um formulário que só existe no navegador
(`vercel.json` manda para o `index.html`). Enquanto a vitrine "Vocês pediram,
saiu" tiver poucos itens, não vale entrar no sitemap. Quando passar de ~5
sugestões atendidas, pré-renderizar (como `/seasons`) e incluir no sitemap e
no `llms.txt`.

## Média — Uma fonte só para o FAQ do blog

Ver `node-express-mongodb/docs/BACKLOG.md`. Resumo: `BLOG_FAQ` e
`SEASONS_FAQ` (em `src/seo/site.js`) têm uma cópia na API para o
`/llms-full.txt`; o ideal é um lugar só.

**Feito em 28/11/2026 (OPS-01):** blog-front PR #37 + blog-backend PR #38; a home e `/seasons` leem o FAQ
de `GET /api/site/faq`, com cópia de reserva e teste de contrato. Item mantido aqui só como registro.

## Média — Estilos de época: Jornal e Terminal (fase 4)

**O que é:** o leitor escolhe o estilo do blog no ícone ao lado do tema:
**Relatório de campo** (padrão desde 01/12/2026, ex-"Visual atual"), **Jornal / máquina de escrever** (sempre papel claro) ou
**Terminal BBS** (sempre escuro). Fiéis à época: com um deles ligado o botão de
tema some e o tema escuro não vale; o tema salvo volta no Relatório de campo
(decisão de 13/11/2026, substitui o Jornal noturno). Post de Tecnologia
convida para o Terminal uma vez só; aceitando, o blog todo fica no Terminal até
ele trocar. Desenhos no canvas "Modo raiz do blog" (claude.ai, privado).

**Feito (fases 1 a 3):**
- `src/utils/skin.js`: estilo salvo no navegador (`skin` = jornal|terminal;
  o "raiz" da fase 1 vira jornal), classes `raiz` + `jornal`/`terminal` no
  `<html>`, aplicadas antes de pintar pelo `public/theme-init.js`; o painel
  não tem estilo de época.
- `SkinToggle` (seletor com os 3 estilos) e `TerminalOffer` (faixa fixa no
  rodapé de post de tecnologia; espera o banner de cookies; resposta em
  `skin-offer`). Eventos GA4 `skin_toggle` e `terminal_offer`.
- Ganchos `skin-*` no React e no `api/prerender.js`; `public/skins/raiz.css`
  (~16 KB) com as paletas, o Jornal e o Terminal.
- Fontes no próprio site em `public/skins/fonts` (só o subconjunto latin,
  licenças em `LICENSES.txt`, cache de 1 ano no `vercel.json`); o navegador
  só baixa as do estilo em uso: Jornal ~190 KB, Terminal ~50 KB, visual atual
  nada.
- Imagens (capas, fotos e as do texto) com as cores originais em todos os
  estilos, sem filtro (decisão de 13/11/2026).

- Sumário e barra de leitura (13/11/2026, valem para todos os estilos):
  `src/utils/headings.js` põe id nos h2/h3 a partir do texto, igual no React e
  no prerender (link `/blog/post#secao` funciona); `PostToc` ("Neste post",
  só h2, a partir de 3 seções, evento `toc_click`) e `ReadingProgress` (barra
  fina no topo, cor da paleta de cada estilo).

- Liga/desliga no painel (13/11/2026): **Painel → Recursos** (`/admin/recursos`)
  tem um cartão com miniatura e interruptor para cada recurso: estilos de
  época, convite do Terminal, sumário e barra de leitura. Cada mudança pede
  "Tem certeza?" com o antes → depois (sem código do app: decisão de 13/11/2026). Backend `GET/PATCH /api/settings/features`
  (cache de 30 s); o front guarda a última resposta em `site-features`, que o
  `theme-init.js` lê antes de pintar. API fora do ar = tudo ligado.

- Posts lidos e % de leitura (13/11/2026): `src/utils/readingHistory.js` guarda
  no navegador (`reading-history`, até 200 posts) o máximo lido e onde parou,
  com a régua da barra de leitura; lido = 75% (como nas seasons). Cartões com
  "✓ Lido"/"42% lido" e barra na capa, "Retome a leitura" na home,
  "Continuar de onde parou" no post e /favoritos virou **Minhas leituras**
  (resumo "você leu X de Y", Lendo agora, Favoritos, Já lidos, apagar
  histórico). Recurso `readingHistory` no painel; Política de Privacidade
  atualizada. Eventos GA4 `resume_reading` e `reading_history_clear`.

**Fase 4 — Detalhes com dados reais:** coluna lateral do post com o sumário fixo,
"Tiragem"/estatísticas (leituras e favoritos reais do `PostDailyStat`) e
comentários como "Cartas do leitor"/"Mural".

**Pronto quando (cada fase):** ligar e desligar sem recarregar; visita nova
abre no estilo salvo sem piscar o atual; texto do post com contraste AA;
Lighthouse de quem nunca liga igual ao de antes; celular de 390px sem rolagem
lateral.

## Média — O que o PageSpeed ainda aponta em `/blog` (relatório de 2026-11-09)

**O que é:** celular 94 e computador 99, mas sobram: bloqueio da renderização
(390 ms no celular, era 350; o único arquivo bloqueante é o CSS principal, ~15 KB),
JavaScript não usado (224 KiB, era 216; numa execução local: pacote do site 74,
GA4 72, Pixel 66 KiB), Speed Index de 4,3 s no celular e descoberta da imagem de
LCP sinalizada no computador. A foto do autor (`author-*.webp`, 22 KB) é servida
maior do que o tamanho exibido (~18 KiB de sobra). **Feito em 26/11/2026:** foto do
autor em 96/256 px com srcset (22 KB → 3,5 KB na home) e comentários em chunk
próprio (JS inicial do leitor de ~181 para ~176 KB gzip); falta medir no PageSpeed.

**Por que importa:** o LCP no celular está em 2,4 s, só 0,1 s dentro da meta, e
sem dados de campo (Chrome UX Report sem volume). Qualquer regressão pequena estoura.

**Caminho sugerido:** CSS crítico inline
para tirar o bloqueio; investigar o LCP no computador. Renderização completa no
servidor é a mudança grande que atacaria Speed Index e JavaScript; medir antes de
decidir. Comparar sempre pela mediana de 3 execuções.

## Baixa — Cockpit: Automações e Placar (C5 e C3, front)

Feitos em 27/11/2026: páginas `/admin/cockpit/automacoes` e `/admin/cockpit/placar`. Pendências:
gráfico de linha das 13 semanas (hoje é tabela, acessível) e edição da agenda esperada das rotinas.
Atualização de 01/12/2026: sem PR nem commit novo para essas duas pendências.

## Média — Cockpit: editar meta e rotinas pelo painel

**O que é:** a C0 entregou a página Hoje (só leitura). A API já tem `GET/PUT /api/cockpit/meta`
e `GET/POST/PUT /api/cockpit/jobs`, mas o painel ainda não tem tela para mudar a meta mensal
nem a agenda esperada de cada rotina (hoje só por chamada direta à API).

**Caminho sugerido:** seção "Configurar" no próprio `/admin/cockpit`, no padrão de
`Features.jsx` (confirmação + aviso de resultado).


## Média — Em PR, aguardando merge (levantamento de 01/12/2026, atualizado em 02/12/2026)

Ordem de merge: backend primeiro quando houver par (a API muda antes do front).

- **Laboratório de experiências (P-28):** leitura em caminhos nos posts, PR #47 (par: blog-backend #55); fichas da fase 1,
  PR #43 (docs). A enquete (PR #48) e o personalizador de leitura (PR #65) já estão na main.
- **Modo tutorial do painel como recurso opcional (P-30):** PR #49 (par: blog-backend #57).
- **Desempenho no painel:** PR #59 (página, PERF-03), #60 ("Quase lá no Google" e funil, PERF-04) e #61 (saúde técnica,
  PERF-05); pares no backend: #67, #68 e #69. Botão "Atualizar agora" (PERF-02) em PR à parte, 03/12/2026.

## Baixa — Feito desde 24/11/2026 (registro, com PR)

Mergeados na main. O par no blog-backend aparece como "backend #n".

- 25/11: caixinha de sugestões e mapa de conteúdo, PR #20 (backend #18).
- 27/11: SEO/GEO com páginas de tema, PR #21 (backend #19); Minhas leituras liga/desliga e Sugira um tema, PR #22;
  pré-diagnóstico gratuito e CTAs, PR #23; Cockpit C0, PR #24 (backend #20); Cockpit C4 e C6, PR #25 (backend #22);
  og:image com capa automática, PR #26 (backend #23); cards e página do post com capa automática, PR #27;
  texto "negócios locais", PR #28 (backend #24); Cockpit C5 e C3, PR #29 (backend #26); consentimento do GA4, Clarity e
  Pixel só depois do Aceitar (T2), PR #30; prerender com o `index.html` do próprio deploy, PR #31; Sprint R5, PR #32
  (backend #27); Sprint R4, PR #33 (backend #28); links de tema e post para os serviços e cache do prerender (R8.2), PR #34.
- 28/11: TEST-07, PR #35; MAP-02, PR #36 (backend #35); OPS-01, PR #37 (backend #38); SEC-09 página de auditoria, PR #38
  (backend #40); DUP-05, PR #39 (backend #44); slug com símbolos em português, PR #40 (backend #46); título do
  pré-diagnóstico (P-16), PR #41.
- 29/11: P-18, serviços no menu e no rodapé, sobre, bloco nos posts e JSON-LD, PR #42.
- 30/11: P-27, métricas do admin com limite de tempo, PR #44 (backend #52); cockpit separa rotina não conectada de
  atrasada, PR #45 (backend #53); admin em 4 grupos com ajuda por página e "Comece aqui", PR #46; WhatsApp correto em
  fonte única e origem discreta no pré-diagnóstico, PR #50.
- 02/12: sitemaps filhos e `dateModified` pela data de conteúdo, PR #55 (backend #64); links internos para
  `/pre-diagnostico` e os temas (páginas órfãs), PR #56; entidade única do negócio (`#negocio`) no JSON-LD, PR #57
  (falta o link do Perfil da Empresa em `PERFIL_EMPRESA_URL`; P-20261201-09, item 2); Relatório de campo como visual
  padrão do blog, PR #54 (P-20261201-02); UTM no Padrão 1.2 nos botões de compartilhar, PR #53 (P-20261201-05);
  enquete anônima de 1 clique, PR #48 (backend #56); personalizador de leitura do post com `?skin=`, PR #65;
  backlog, PR #58.
- 02/12, dependências e testes: grupo "menores", PR #51; `lucide-react` 1.82.0 com ícones de marca próprios, PR #62
  (substitui o #52 do Dependabot); Tailwind CSS 4.3, PR #63 (substitui o #18); `jsdom` 31, PR #17; teste instável do
  `useExperiment`, PR #64.
