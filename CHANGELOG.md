# Changelog

Formato livre, mais recente primeiro.

## 02/01/2027 · trava contra soft 404 e URL quebrada no sitemap

- Conferência no ar em 02/01: as 38 URLs do sitemap respondem 200, e post, tema, season e caminho inventados respondem 404 com `noindex`. Não havia soft 404, então nada mudou no site.
- `api/sitemap-404.test.js`: cada formato de URL do sitemap e quatro endereços inventados passam pelas reescritas do `vercel.json` e pelo prerender, com a API simulada. Roda no `npm test`, e portanto na CI.
- `npm run conferir:sitemap`: a mesma conferência contra o site publicado, com o sitemap de verdade. Fica fora da CI, para uma queda do site não barrar PR.

## 28/12/2026 · D4 · Kit clientes inativos no meio do post

- Decisão D4 do Marcos (28/12): o kit vira a oferta do meio do post. Nos posts de **Marketing, Negócios e Tráfego** (o público do kit: dono de negócio), a caixa do meio mostra o "Kit clientes inativos" no lugar da newsletter. Nos de Tecnologia, Carreira, Design e Growth fica a caixa da newsletter, como antes. Lista em `src/config/kitInativos.js`.
- O cartão leva para `servicos.marck0101.com.br/produtos/planilha-inativos`, onde está o pedido com e-mail obrigatório e newsletter opcional (D1). O blog não pede e-mail no cartão. O link vai sem UTM (link entre sites próprios, Padrão de UTM) e sem `noreferrer`, porque o catálogo grava `blog.marck0101.com.br` como origem do pedido.
- O texto descreve só o que a página do catálogo entrega (3, 6 e 12 meses, mensagem por grupo, acompanhamento), sem prometer resultado.
- Quem já assina a newsletter também vê o kit, porque o kit é outra coisa. A caixa da newsletter continua escondida para quem assina.
- Evento novo: `kit_cta_click` {`link_location: post_meio`, `item_id: kit-clientes-inativos`, `post_slug`, `post_category`}. O `generate_lead` (`lead_source: planilha-inativos`) segue no catálogo, depois do 2xx.
- CSS: `a.kit-cta` dentro de `[data-newsletter-slot]` fica branco também no tema escuro e no Relatório. As regras de link do `.post-content` pintavam o texto do botão da cor do fundo. Conferido com print em 390 e 1280 px, nos temas claro e escuro.
- Recursos (painel): a descrição de "Inscrição no meio do post" explica o kit. O recurso já estava ligado em produção em 28/12, então o kit aparece assim que este PR entrar.
- **Testes:** `PostNewsletterMid.test.jsx` (kit nas três categorias, link sem UTM e sem noreferrer, evento, quem já assina, recurso desligado e post curto). Os testes antigos da newsletter passam a usar um post de Tecnologia.

## 26/12/2026 · rodapé sem prometer resultado

- Pedido do Marcos (26/12), na mesma linha do topo da home (D6, opção A): o texto de apresentação do rodapé deixa de dizer "Estratégias práticas para quem quer resultados reais".
- Texto novo: "Blog do Marcos Henrique Corrêa sobre tráfego pago, dados e código: o que eu testo em campanhas e sites, com os números e as fontes."
- **Teste:** `Footer.test.jsx` confere o texto novo e barra "resultados reais".

## 25/12/2026 · T1 · prerender devolve 503 quando a API não responde

- Item T1 da fila de conversão de 23/12. Quando a API não respondia em 6 s (ela leva ~11 s para acordar depois de parada), o `catch` do `api/prerender.js` devolvia o `index.html` cru com **200**: título "Marcos Henrique Corrêa | Blog de marketing, tráfego e dev" e a descrição da home em qualquer post. Em 23/12 a primeira leitura de 4 posts veio assim; o Google veria vários posts iguais.
- **Nova tentativa:** a busca principal de cada rota (post, tema, season, `/seasons`, `/blog`) tenta de novo em timeout, erro de rede ou 5xx: 1ª tentativa com 6 s, 2ª com 14 s (a 1ª já acordou a API). As buscas complementares (menu, vitrine, FAQ, relacionados) continuam com 6 s e sem nova tentativa. 404 da API continua 404 na hora, sem nova tentativa.
- **Prazo da função:** `maxDuration: 40` no `vercel.json` (pior caso ~26 s: 6 + 14 + 6 s das complementares do post; o Hobby aceita até 60 s).
- **Falha nas duas:** **503** com `Retry-After: 60` e `Cache-Control: no-store` (a CDN não guarda), com o HTML do app no corpo: o leitor vê a página normal e o React busca o post no navegador. O erro do shell (`index.html`) também ganhou `Retry-After`.
- **Log:** `[prerender] nova tentativa motivo=… rota=…` e `[prerender] api_indisponivel motivo=timeout|rede|http_5xx|erro rota=/blog/<slug> status=503`, para contar nos logs da Vercel. Só o caminho, sem parâmetros do visitante.
- **Testes:** `api/prerender.test.js` ("API lenta ou fora do ar"): timeout → nova tentativa → 200 com o título do post; timeout nas duas, erro de rede e 5xx → 503 com `Retry-After`, `no-store` e o `#root` e os scripts do app; 404 sem mudança; tema, season, `/seasons` e `/blog`; nenhuma URL de post sai com 200 e o título da home; as tentativas cabem no `maxDuration`.

## 25/12/2026 · link do LinkedIn no Padrão de UTM 1.2 (T5)

- Acompanha o PR do blog-backend de mesmo nome de branch (`fix/utm-padrao-1-2`), que muda as UTMs da newsletter e do LinkedIn.
- `src/utils/linkedin.js` (`linkedinArticleUrl`, usado na prévia do comentário antes de salvar o slug): `utm_content=comentario` → `comentario-fixado` e `utm_campaign=post-<slug>` corta em 100 caracteres (antes 80), como no backend e no `Padrão de UTM.md`.
- `src/utils/contracts/slug-cases.json` copiado do backend (caso novo de slug longo) e hash atualizado.
- Painel de Métricas: nada muda. A lista "Campanhas" mostra o `utmCampaign` como chegou; nenhum filtro usa os nomes antigos.
- **Testes:** `src/utils/contracts/contratos.test.js`.

## 25/12/2026 · T4 · formulário curto no pré-diagnóstico

- **Página `/pre-diagnostico`:** o WhatsApp continua sendo a primeira opção (topo e fim). No fim, abaixo dos botões, entra um formulário curto (`src/components/PreDiagnosticoForm.jsx`): "Site ou nome do negócio", "Cidade", "Seu e-mail ou WhatsApp" e uma mensagem opcional (até 1000), com a frase de para que servem os dados e o link para a política de privacidade. No topo, uma linha "Prefere não abrir o WhatsApp? Deixe os dados no formulário" leva até ele (`#formulario`). O e-mail continua como alternativa.
- **Envio:** `POST /leads/pre-diagnostico` pelo `api.js` (`src/services/leads.service.js`), com `source` = `getAttribution()` + `path`, `ref` (`?ref=`, a LP manda `lp`) e `from` (`?de=`, post de onde a pessoa veio). Honeypot `website` como na caixinha.
- **Sucesso:** "Pedido recebido. Eu faço a análise e te mando o relatório curto em PDF pelo contato que você deixou. Se fizer sentido, depois a gente conversa 20 minutos." (só o que a página já prometia, sem prazo). **Erro:** a mensagem da API (ou "Não consegui enviar agora.") e o link do WhatsApp, com o evento `pre_diagnostico_cta` em `link_location: "form_erro"`.
- **Medição:** `generate_lead` com `lead_source: "pre-diagnostico"` e `form_location: "pre_diagnostico"` (mais `origin_path`, `ref` e UTMs da URL, quando houver) e Pixel `Lead`, **só depois da resposta 2xx**, pelo `trackEvent` (respeita o consentimento). Contato, negócio e cidade nunca vão no evento.
- **Política de privacidade:** item novo "Pedido de pré-diagnóstico" (que dados, para quê, sem newsletter), uso em "Como usamos" e guarda em "Por quanto tempo" (banco do blog e aviso no e-mail do Marcos, sem prazo automático, exclusão a pedido). Atualizada em dezembro de 2026.
- **Depende do backend:** blog-backend `feat/lead-pre-diagnostico` (rota nova) no ar antes deste deploy; sem ela o formulário mostra o erro e o WhatsApp.
- **Testes:** `src/components/PreDiagnosticoForm.test.jsx`, `src/pages/Blog/PreDiagnostico.test.jsx` e `e2e/publico/formularios.spec.js` (API simulada).

## 25/12/2026 · T6 · aceite único dos quatro sites, desligado por variável

- Pedido T6 da fila de conversão. Fica **desligado** até a decisão D2 do Marcos: só liga com `VITE_CONSENT_SHARED=1` no build, junto com os outros três sites.
- Cookie `m0101_consent` em `.marck0101.com.br` (`Path=/`, 180 dias, `SameSite=Lax`, `Secure`), valor `v1|AAAA-MM-DD|a1d0` (versão, data da escolha, análise sim/não, anúncios reservado e sempre `d0`). A escolha feita em qualquer um dos quatro sites vale para os outros; revogar num vale para todos.
- Ligado: sem cookie = "não" e banner aberto; Recusar com o mesmo destaque de Aceitar; texto do banner e da política igual nos quatro; só análise (`ad_storage`, `ad_user_data` e `ad_personalization` negados); a chave antiga não vira aceite; `?notrack=1` continua vencendo.
- Desligado (padrão), tudo igual a antes. Formato, como ligar e o que muda: `docs/OPERACAO.md`, "Aceite único dos quatro sites".
- No blog, com a variável ligada: o Pixel da Meta não carrega (anúncios), o GA4 direto ganha `consent default` com anúncios negados, e a política mostra a seção 8 (só na página React; o prerender fica igual, para não conflitar com o #109). `TerminalOffer` passa a perguntar "já respondeu?" pela mesma função do banner.
- **Testes:** `src/utils/consentimentoUnico.test.js` (formato, mesmos casos dos outros repositórios) e `src/utils/analytics.consentUnico.test.jsx` (desligado = igual; ligado: sem cookie, aceitar, recusar, cookie de outro site, revogar, chave antiga, notrack, banner).

## 25/12/2026 · inscrição no topo da home do blog

- Item T8 da fila de conversão (P-20261225-11). O único formulário da home ficava a cerca de 5.550 px, numa página de 6.470 px, e o botão "Assinar a newsletter" do topo só rolava até lá.
- O topo passa a ter o `SubscribeForm` compacto (e-mail e "Assinar", com "Escolher temas" para abrir o completo), com `location="home_topo"` e âncora própria (`#assinar-topo`). A caixa do fim continua igual, com `#assinar`, então o "Assinar" do cabeçalho e do rodapé segue levando para ela. Quem já assina vê só a linha de agradecimento.
- Sai o `newsletter_cta_click` do botão do hero, porque o botão não existe mais. O funil passa a ser medido por `newsletter_form_start` e `generate_lead` com `form_location: home_topo`.
- Painel (Métricas): "Página inicial" vira "Página inicial (fim)", e entra "Página inicial (topo)" para `home_topo`.
- Texto do topo (decisão D6 do Marcos, 26/12, opção A): título "Tráfego pago, dados e código, medidos de ponta a ponta." e subtítulo "O que eu testo em campanhas e sites, com os números, as fontes e o que não deu certo. Por Marcos Henrique Corrêa." Saem "Marketing que converte. Conteúdo que cresce." e o "resultados reais", que prometia resultado. O `<title>` e a descrição da página não mudam.
- Sem teste A/B, porque o tráfego é pequeno. A comparação é por período, pelo banco: `source.location` `home_topo` contra `home`.
- **Teste:** `e2e/publico/formularios.spec.js` confere que o campo e o botão aparecem sem rolar em 390 e 1280 px, que o envio vai com `location: home_topo` e que as duas âncoras existem.

## 23/12/2026 · season com título próprio quando o nome é longo

- Achado da conferência de indexabilidade de 23/12 (`C:\dev\saidas\seo\indexabilidade-2026-12-23.md`). /temas/seguranca-na-diretoria e /seasons/seguranca-e-pauta-de-diretoria tinham o mesmo título, "Segurança é pauta de diretoria | Marcos Henrique Corrêa", porque o "| Season |" não cabia em 60 caracteres e sumia.
- `seasonTitle` agora usa "Título | Season | autor" quando cabe e, se não couber, "Season: Título | autor" ou "Season: Título". A season de segurança fica "Season: Segurança é pauta de diretoria". As outras duas seasons e os temas não mudam. O texto da página, o H1 e os posts também não mudam.
- **Teste:** `src/seo/titulos.test.js`.
## 23/12/2026 · origem certa nas inscrições de tema e season, e link "Assinar" que leva a algum lugar

- Pedido P-20261223-08 (meta: saldo positivo de inscritos até 07/01). Abri no ar as 37 URLs do sitemap: as 25 de post já têm a caixa de inscrição no fim do texto (`posicao="fim"`). A caixa do meio está desligada no painel. Nenhum post mudou: status, data, título e texto ficam iguais. Relatório: `C:\dev\saidas\seo\inscricao-newsletter-2026-12-23.md`.
- **Origem:** `ClusterPage`, `SeasonPage` e `Seasons` montavam `<SubscribeForm />` sem `location`, então a inscrição feita ali ia como `form_location: "home"` no `generate_lead` e como `source.location: "home"` no cadastro. Agora vão como `tema`, `season` e `seasons`. O painel de métricas ganhou os nomes dessas origens e de `post_meio`, e "post" virou "Fim de um post".
- **Link "Assinar newsletter":** em `/sobre`, `/pre-diagnostico` e nas outras páginas sem caixa, o link do cabeçalho e do rodapé apontava para um `#assinar` que não existia. Agora ele vai para `/blog#assinar`, e a home rola até a caixa depois que a lista carrega, como já acontecia com `#faq` (`src/utils/linkAssinar.js`).
- **Testes:** `src/components/SubscribeForm/origem.test.jsx` (todo `<SubscribeForm>` do site passa `location`, e a origem chega ao evento e ao cadastro) e `src/utils/linkAssinar.test.js`.

## 22/12/2026 · link de conteúdo para /seasons (auditoria de links internos)

- Pedido P-20261222-41 (meta: 20 de 30 URLs indexadas até 07/01). Contei os links internos de conteúdo (fora de header, nav e footer) que chegam a cada URL do sitemap: das 37, só `/seasons` tinha menos de 2 (0 de conteúdo; os 36 que chegavam vinham do menu e da trilha).
- Cada página de season (`SeasonPage.jsx`) ganha, depois da lista de episódios, a frase "Esta é uma das seasons do blog: séries de posts para ler em ordem." com o link "Ver todas as seasons →". Com 3 seasons publicadas, `/seasons` passa a ter 3 links de conteúdo.
- Nenhum post mudou (status, data, título e texto ficam iguais). Relatório: `C:\dev\saidas\seo\links-internos-2026-12-22.md`.
- **Teste:** `src/pages/Blog/SeasonPage.test.jsx`.

## 22/12/2026 · quem já assina não vê mais as caixas de inscrição

- Pedido do Marcos depois do #103. Quando a inscrição dá certo, ou quando o e-mail já estava cadastrado (409), o navegador ganha a marca `mk_newsletter_assinante` no `localStorage` (`src/utils/newsletterAssinante.js`). Ela guarda só a data, nunca o e-mail.
- Com a marca, a caixa do meio do texto não monta (`PostNewsletterMid`, sem espaço reservado). As outras (fim do post, home, temas e seasons) viram uma linha, "Você já recebe os próximos artigos por e-mail", que mantém a âncora `#assinar`, para o link do cabeçalho continuar funcionando. Os temas da newsletter também não são buscados.
- O cancelamento pelo link do e-mail (`/cancelar-inscricao`, `Unsubscribe.jsx`) tira a marca, e as caixas voltam.
- A marca vale só para aquele navegador: em outro aparelho, ou se a pessoa limpar os dados, as caixas voltam. Sem `localStorage` (navegação privada restrita), tudo continua como antes.
- **Testes:** `src/utils/newsletterAssinante.test.js`, `SubscribeForm.test.jsx` e `PostNewsletterMid.test.jsx`.

## 22/12/2026 · caixas de inscrição no meio e no fim do texto dos posts

- A caixa do meio (já ligada em Recursos > "Inscrição no meio do post") sai do topo do post e passa a entrar no meio do texto: entre os blocos de primeiro nível, perto da metade, de preferência no começo de um `<h2>` (nunca deixa um título sozinho no fim do trecho de cima). Post com menos de 6 blocos fica só com a caixa do fim. Componente novo `PostNewsletterMid`, por portal e antes da pintura (sem pulo de layout); o texto do post e o HTML do prerender não mudam, a caixa só existe no navegador (`data-nosnippet`).
- A caixa do fim sai do rodapé do post e vai para logo depois do FAQ (antes de compartilhar, séries e relacionados). O link `#assinar` do cabeçalho continua levando a ela.
- Mesmo `SubscribeForm` e mesmo `POST /subscribers`; sem segundo fluxo. `newsletter_subscribe` (`post_slug`, `posicao`) já existia; `newsletter_form_start` ganha `post_slug` e `posicao` nos formulários do post. Mapa do funil em `C:\dev\saidas\blog\funil-inscricao-2026-12-22.md`.
- Sem mudança em texto, título, canonical, JSON-LD, FAQ ou banco. Quem já assinou continua vendo as caixas (não há registro disso no navegador).
- **Testes:** `src/components/PostNewsletterMid/PostNewsletterMid.test.jsx`.

## 21/12/2026 · P-20261221-10 · texto das listas visível no #root, fora do `<noscript>`

- Home, `/seasons`, `/seasons/:slug`, `/temas/:slug`, `/sobre` e `/pre-diagnostico`: o texto do `api/prerender.js` sai dentro do `#root` (função `listRoot`), como no post desde o SEO de IA. Antes ia só em `<noscript>`: o HTML inicial chegava com menos de 10 palavras e extratores como o Readability descartam `<noscript>`. O React troca o conteúdo ao montar (`createRoot`).
- Das 10 URLs do blog em "Detectada, não indexada" no relatório Páginas de 10/12, 5 são destas páginas (3 temas, 1 season e `/sobre`). Placar completo em `C:\dev\saidas\blog\placar-indexacao-2026-12-21.md`.
- Privacidade (noindex) e 404 continuam em `<noscript>`. Títulos, descrições, FAQ, JSON-LD, canonical e sitemap não mudaram. Nenhum post mudou.
- Empilhado sobre o PR #99 (que já inclui o #97): mexe nas mesmas funções do `api/prerender.js`.
- **Testes:** `api/prerender.test.js` (as 6 páginas: `<h1>` e navegação no `#root`, sem `<noscript>`) e `src/seo/intros.test.jsx`.

## 19/12/2026 · P-20261219-01 · texto próprio em /pre-diagnostico, /seasons e nas séries de IA e mídia paga

- As 4 páginas curtas que faltavam depois do P-20261217-09 ganham texto em `src/seo/intros.js` (as duas séries em `SEASONS`; `/seasons` e `/pre-diagnostico` no mapa novo `PAGINAS`, lido por `paginaIntro`). O mesmo HTML sai na página e no `api/prerender.js`.
- Títulos, descrições, FAQ e JSON-LD não mudaram. Nenhum post mudou.
- **Testes:** `src/seo/intros.test.jsx`, `src/pages/Blog/PreDiagnostico.test.jsx` e `api/prerender.test.js`.
## 19/12/2026 · Celular: áreas de toque e estado do menu (P-20261219-23)

- Teste no celular (360, 390, 768 e 1280) na home, post, tema, `/pre-diagnostico`, `/seasons`, `/sobre` e menu: sem rolagem horizontal e sem erro de página.
- O botão do menu informa se está aberto (`aria-expanded` e `aria-controls`); antes, o leitor de tela só ouvia o nome.
- Abaixo de 768 px, os botões do cabeçalho, os itens do menu e os links do rodapé têm pelo menos 44 px de altura. No computador nada muda.
## 17/12/2026 · Painel: menu recolhível e uso só com o teclado

- **Menu:** Ctrl+B ou o botão ao lado do nome recolhe a sidebar para só ícones (nome da tela no hover e no foco). A escolha fica no navegador (`admin-menu`) e o `theme-init.js` a aplica antes de pintar. A largura vem de `--admin-menu` (`global.css`). No editor do post, Ctrl+B continua sendo negrito.
- **Atalhos:** `?` lista todos e `G` + letra abre cada tela (`tecla` em `config/adminPages.js`). Não disparam ao digitar nem com janela aberta, e podem ser desligados na lista.
- **Foco:** link "Pular para o conteúdo"; foco no conteúdo ao navegar pelo menu; janelas prendem o foco e o devolvem ao fechar (`hooks/useDialogFocus.js`).
- **O que só abria com o mouse** agora abre com Enter: prévia do post na lista e na grade, linha da lista de envios, escolha de imagem da galeria e "Publicar agora" do calendário. Para mudar a data de um rascunho sem arrastar, use a data no editor.
- O blog público não mudou, exceto o foco na imagem ampliada.

## 15/12/2026 · JSON-LD: gestor de tráfego primeiro

- Decisão do Marcos: `jobTitle` do Person (`src/seo/site.js`) passa de "Desenvolvedor Full Stack & Gestor de Tráfego" para "Gestor de Tráfego e Desenvolvedor Full Stack". `@id` e foto não mudaram; texto da `/sobre` não foi tocado. As demais descrições públicas já começavam por gestor de tráfego. Não há `check:termos` neste repositório (o do blog-backend também varre `src/` e `api/` daqui).

## 15/12/2026 · /sugestoes com noindex

- Decisão do Marcos: `/sugestoes` (formulário, fora do sitemap) sai do índice, como `/favoritos`. Ela ganha `X-Robots-Tag: noindex` no `vercel.json` e `robots="noindex"` no `<SEO>`. O canonical sem query string (#94) continua. Testes: `api/robots-headers.test.js` e `src/pages/Blog/Suggestions.test.jsx`.

## 15/12/2026 · /sugestoes indexada com `?de=`: canonical no cabeçalho HTTP

- **Causa:** `/sugestoes` é servida pelo `index.html` estático e o `<link rel="canonical">` só nascia depois do React (Helmet). Robô sem JavaScript, ou antes da renderização, via a página sem canonical, e o Google indexou `/sugestoes?de=/temas/seguranca-na-diretoria`.
- **Correção:** `vercel.json` passa a enviar `Link: <https://blog.marck0101.com.br/sugestoes>; rel="canonical"` em `/sugestoes` (o `source` casa só o caminho, então vale para qualquer query string). O canonical do Helmet (`<SEO url="/sugestoes">`) continua igual. Sem `noindex`: decisão de produto.
- **Testes:** `api/robots-headers.test.js` e `src/pages/Blog/Suggestions.test.jsx`.
- **Depois do deploy:** `curl -sI "https://blog.marck0101.com.br/sugestoes?de=/x"` deve trazer o `link:`; pedir nova inspeção da URL no Search Console.

## 14/12/2026 · LinkedIn: prévia do link do blog em "Em destaque > Adicionar link"

- **Causa:** o `og:image` dos posts era a capa em WebP (formato em que o painel salva). O LinkedIn não gera prévia com og:image em WebP; o post do feed aparece porque já tem cartão em cache ou o usuário sobe a imagem. O HTML, o `og:url`, o canonical, o robots.txt e a resposta ao `LinkedInBot` estavam corretos (conferido com curl).
- **Correção:** capa `.webp` sai como `og:image` / `twitter:image` apontando para `GET /api/posts/slug/:slug/og.jpg` (backend, mesmo nome de branch), JPEG 1200x630, mais `og:image:type`, `og:image:width` e `og:image:height`. UTM continua fora de `og:url` e do canonical.
- **Depois do deploy (front e backend):** abrir o Post Inspector do LinkedIn com a URL do post e clicar em "Inspect" para renovar o cache.
- **Testes:** `src/seo/site.test.js` e `api/prerender.test.js` (inclui o user agent do LinkedInBot, com e sem UTM).

## 14/12/2026 · Search Console: conferência automática de indexação

- `/admin/search-console` agora mostra todos os posts publicados com estado (indexado, detectado, rastreado, erro, outro ou não checado), última checagem, último rastreio e origem do conferido (automático ou manual).
- Seção "Não indexados há mais de 7 dias" com 3 a 5 sugestões de link interno (post de origem e âncora; só sugestão, nada é editado).
- Botão "Conferir agora (próximo lote)"; avisos de carregamento, erro, conta de serviço não configurada e cota esgotada. "Marcar como conferido" continua como sobrescrita manual.
- Usa `GET /api/posts/search-console/status` e `POST /api/posts/search-console/conferir-agora` (par: blog-backend, mesma branch; publicar o backend primeiro).
- **Testes:** `src/pages/Admin/SearchConsole.test.jsx` (serviço mockado).

## 14/12/2026 · P-20261214-39 · "quem escreve" sem "full stack" na home e no FAQ

- `HOME_DESCRIPTION` (e o `<meta name="description">` do `index.html`) passa a "gestor de tráfego e desenvolvedor". Resposta "Quem escreve os artigos?" da reserva do FAQ: "gestor de tráfego com base em desenvolvimento, de Santa Rosa/RS".
- `FAQ_HASH` atualizado em `src/seo/site.test.js` (mesmo valor de `tests/site/faq.test.mjs` do blog-backend). A fonte do FAQ é a API (`app/config/siteFaq.js` do backend): a resposta nova só aparece em produção depois do deploy do backend; até lá a reserva e a API divergem.
- `/sobre` (`src/seo/about.js`) não foi tocada: a menção à GH segue em aberto.

## 14/12/2026 · Painel: posts publicados ainda não conferidos no Search Console

- **Tela nova** `/admin/search-console` (menu Resultados / Audiência): lista os posts publicados sem conferência, com botão "Abrir" e "Marcar como conferido". Marcar tira o post da lista.
- Usa `GET /api/posts/search-console/pendentes` e `PATCH /api/posts/:id/search-console` (par: blog-backend, mesmo nome de branch). Sem o backend no ar a tela mostra erro com "Tentar de novo".
- **Testes:** `src/pages/Admin/SearchConsole.test.jsx`.

## 14/12/2026 · Indexação: barra final nas URLs

- URLs com barra no fim (`/blog/`, `/blog/slug/`, `/seasons/`, `/temas/slug/`, `/sobre/`, `/pre-diagnostico/`) davam 404 com noindex. Agora fazem redirect 308 para a versão sem barra, a mesma do sitemap e do canonical. Só `vercel.json`; nenhum conteúdo de post foi alterado.

## 17/12/2026 · Texto próprio nos temas, na season de segurança e em /sobre

- Os 5 temas e a season "Segurança é pauta de diretoria" ganham um texto de apresentação, com fonte em cada dado e links para os artigos. Fonte única em `src/seo/intros.js`, usada pela página e pelo `api/prerender.js`.
- `/sobre` ganha duas seções: os cinco temas do blog e de onde vêm os números.

## 07/12/2026 · Métricas: saldo mensal da newsletter

- Cartão novo em **Métricas**, "Saldo mensal da newsletter": entradas menos saídas nos últimos 12 meses. A barra verde mostra crescimento e a vermelha mostra queda. A tabela traz o motivo das saídas: link do e-mail, painel, limpeza ou sem registro. Não depende do período escolhido no topo. Backend: `GET /metrics/subscribers/monthly` (PR #103).
- Dois cartões novos na origem dos assinantes: "Origem / meio da visita (UTM)" (`byUtmSourceMedium`) e "Por que saíram" no período (`unsubscribedByReason`). Uma resposta antiga sem esses campos mostra "sem dados" em vez de quebrar.

## 07/12/2026 · Modo semanal da newsletter no painel

- Bloco novo em **Recursos**, "Como a newsletter sai": escolhe entre "Um aviso a cada post" e "Resumo semanal". No semanal, também se escolhe o dia, o número de links (2 ou 3) e o assunto, que aceita `{titulo}`.
- Ao trocar de modo, a tela diz o que muda antes de salvar, e o botão diz a ação ("Passar para o resumo semanal"). Só os campos alterados vão para `PATCH /newsletter/settings` (backend PR #102, já na main).

## 07/12/2026 · Inscrição no meio do post

- Caixa de inscrição compacta logo depois da Resposta direta, com promessa concreta e isca opcional (material entregue na hora da inscrição). Liga e desliga em **Recursos** ("Inscrição no meio do post"); nasce desligada.
- Texto editável em Recursos (promessa, isca e link https da isca), salvo em `PATCH /settings/newsletter-box`. Depende do backend PR #101.
- Evento GA4 `newsletter_subscribe` com `post_slug` e `posicao` (`meio` ou `fim`), disparado só depois da resposta 2xx do backend. Recusa (409) ou erro não disparam.
- Sem pulo de layout: o recurso é lido uma vez ao abrir o post, e o texto da última resposta fica no navegador.

## 06/12/2026 · Medição pelo GTM único (preparado, desligado)

- Nova variável `VITE_GTM_ID`. Sem ela, nada muda (GA4, Clarity e Pixel direto). Com ela, só o `gtm.js` carrega, depois do aceite, com Consent Mode v2 padrão negado e só `analytics_storage` liberado no aceite; anúncios seguem negados.
- Eventos e Core Web Vitals vão ao `dataLayer` com os mesmos nomes e parâmetros. ID fora do formato `GTM-[A-Z0-9]+` é ignorado.
- CSP sem mudança. Passo do Marcos (montar e publicar o contêiner antes de pôr a variável na Vercel) em `docs/OPERACAO.md`.
## 06/12/2026 · Acessibilidade das páginas públicas

- Auditoria com axe-core (WCAG 2 A/AA e boas práticas) em home, post, /seasons, season, tema, busca, /sobre, /privacidade e /sugestoes, no claro e no escuro, com a API simulada. Resultado: de 18 violações em 8 regras para 0.
- **/sobre e /privacidade no escuro:** o texto ficava tinta sobre tinta (contraste 1,1:1). A regra do relatório (`html.relatorio .prose`) vencia o `prose-invert`; ganhou `html.relatorio.dark .prose`. Nenhuma cor da marca mudou.
- Rodapé: títulos das colunas de h3 para h2 (mesma aparência), sem pular nível depois do h1.
- Menu das categorias e trilhas "Você está em" ganharam nome (`aria-label`), sem landmarks repetidos.
- Botão de compartilhar no X: ícone em SVG no lugar da letra, o nome acessível agora bate com o visível.
- Home: o bloco de abertura virou região nomeada pelo H1.
- Não há botão flutuante de WhatsApp no blog; os links de WhatsApp (rodapé, compartilhar) já têm nome. Não precisa de deploy do backend.
## 06/12/2026 · SEO: títulos de tema/season em até 60 caracteres

- Achado da varredura de 06/12: títulos de tema e season ("… | Tema | autor", "… | Season | autor") e o da página Sobre passavam de 60 caracteres; a meta description da season vinha inteira do painel (até 207).
- `fitTitle` usa o sufixo mais longo que cabe (`| Tipo | autor` → `| autor` → só o título), a mesma regra que o post já tinha. `seasonTitle`/`seasonDescription` servem o React e o prerender.
- A meta description da season é cortada em 160; o texto visível na página continua inteiro.
- Título da Sobre: "Sobre Marcos Henrique Corrêa | Gestor de tráfego no RS".
## 05/12/2026 · Tabela no editor do post

- **Editor (TipTap) com tabela** (P-20261203-06): botão "Inserir tabela" (3 x 3, primeira linha de cabeçalho). Com o cursor na tabela aparecem linha abaixo, coluna à direita, apagar linha/coluna, cabeçalho liga/desliga e remover tabela. Tab anda de célula em célula.
- Tabela salva pela API (thead/tbody, scope, style) abre com linhas e colunas, não mais como "células coladas".
- O HTML do editor sai **sem style e sem colgroup**, igual ao que o backend guarda: salvar e abrir de novo não muda nada e não acusa "alterações não salvas". Por isso não há como redimensionar coluna.
- **Post publicado:** cabeçalho em negrito com linha embaixo, sem margem do `<p>` nas células, com as cores das skins. A rolagem lateral no celular já existia.
- Precisa do blog-backend com a sanitização da tabela (PR par). Deploy: backend antes do front.
- Testes: `tableExtensions.test.js` (unidade) e `e2e/tabela.spec.js` (painel + backend real).
## 06/12/2026 · TEST-08 · E2E das rotas públicas com a API simulada

- `npm run test:e2e:publico` (Playwright, roda na CI): home, post, season, tema, busca, envio de comentário (confere o corpo do POST e o aviso de aprovação), assinatura da newsletter (payload, duplicado e sucesso) e o aviso de cookies (Aceitar e Recusar).
- API toda simulada com `page.route` (`e2e/fixtures/`, formatos dos serviços de `src/services`): sem backend, banco nem rede. O que sai para fora do app é bloqueado e registrado.
- Cookies: sem resposta, ao recusar e no `/admin`, nenhuma requisição para googletagmanager, google-analytics, clarity.ms ou connect.facebook.net; ao aceitar, GA4, Clarity e Pixel são pedidos.
- Host de produção sem mexer no app: o Chromium resolve `blog.marck0101.com.br` para a máquina local (`--host-resolver-rules`) e o Vite do teste libera o host. Mudança só em testes e CI; não precisa de deploy.
## 06/12/2026 · Dependências: corrige vulnerabilidade crítica do cross-spawn

- `cross-spawn` 7.0.6 → 7.1.2 (injeção de comando no Windows) e `minimatch` 11.0.8 → 11.0.10, só no lockfile via `npm audit fix`. `npm audit`: 1 crítica + 1 baixa → 0.
- Dependência de desenvolvimento, sem mudança de comportamento no site. Não precisa de deploy do backend.

## 06/12/2026 · Testes: cobertura dos módulos menos testados

- Testes novos, sem mudança de código da app:
  - `utils/analytics.load.test.js`: carregamento adiado (3 s ou 1ª interação), GA4/Clarity/Pixel ligando e desligando por rota e consentimento, fila do GA4, `?notrack`, evento `ai_referral`, Core Web Vitals;
  - `services/posts.service.test.js`, `services/comments.service.test.js`, `services/api.test.js` (interceptors: `_ts`, `cacheable`, 401 no painel);
  - `utils/attribution.test.js`, `utils/memo.test.js`, `utils/readingTime.test.js`, `utils/sidebarBadges.test.jsx` (selos de comentários pendentes e sugestões novas).
- Linhas: `analytics` 32% → 99%, `posts.service` 5% → 100%, `comments.service` 8% → 100%, `attribution` 11% → 100%, `memo` 0% → 100%, `readingTime` 38% → 100%, `pendingComments` 8% → 100%, `newSuggestions` 15% → 100%, `api` 61% → 100%. Total de linhas 42,9% → 46,3%.

## 03/12/2026 · Cockpit: gráfico das 13 semanas no Placar

- "Últimas 13 semanas" vira um cartão por número com uma linha das 13 semanas (cada número na sua escala), a meta semanal como linha de referência rotulada e a semana atual com ponto vazado. Semana sem dado quebra a linha.
- Passar o mouse, tocar ou usar as setas do teclado mostra o valor, as datas e a situação da semana. A tabela continua em "Ver tabela".
- Componente novo `WeekLineChart`. Não precisa de deploy do backend.

## 03/12/2026 · Cockpit: editar a meta mensal e a agenda das rotinas pelo painel

- **Hoje:** "Editar meta" no tile Receita do mês. Aceita 15000, 15.000 ou R$ 15.000,00, pede "Tem certeza?" com o antes → depois e recarrega o ritmo da receita (`PUT /api/cockpit/meta`, que já existia).
- **Automações:** "Editar agenda" em cada rotina: nome, "esperado a cada" e folga em minutos, horas ou dias. Os limites são os da API (de 1 minuto a 31 dias); só o que mudou vai para `PUT /api/cockpit/jobs/:job`, depois da confirmação.
- A folga 0 aparece como "sem folga". Antes aparecia "1 min", que não era o que a API usa.
- Não precisa de deploy do backend.

## 03/12/2026 · Redirecionador /r e blog satélite

- **`/r/:token`** vai para o redirecionador do backend (`api.blog.marck0101.com.br/r/:token`) com `X-Robots-Tag: noindex, nofollow` (PR #70; par: blog-backend #85).
  - Os links precisam usar `blog.marck0101.com.br/r/...`: o domínio raiz é outro projeto.
- **HTML pré-renderizado:** o rodapé do post e o `<noscript>` das listas ganham a navegação do blog (artigos, temas, seasons, sobre, pré-diagnóstico) (PR #69).
  - Na auditoria de 02/12, `/sobre`, `/seasons/*`, `/temas/*` e `/pre-diagnostico` tinham só 1 ou 2 links internos no HTML bruto.
- **Blog satélite** (`marck0101.blogspot.com`) no `sameAs` da entidade `Person`, sem mudar o `@id` (PR #69).

## 03/12/2026 · TEST-08 · Teste de ponta a ponta do agendamento

- `npm run test:e2e` (Playwright, local e opcional): login → criar e agendar no editor → a data chega → rotina diária → post no ar → aviso pendente no Dashboard e em Envios, contra o backend real com MongoDB em memória (`e2e/servidor.mjs`). Instruções no README.

## 03/12/2026 · PERF-02 · "Atualizar agora" no Desempenho

- Botão "Atualizar agora" na página Desempenho: roda na hora a coleta do GA4 e do Search Console (`POST /api/dashboard/performance/refresh`, par no blog-backend) e recarrega as seções. Mensagens para Google não configurado (409), limite de 3 por hora (429, com os minutos que faltam) e falha parcial. Testes em `Performance.test.jsx`.

## 02/12/2026 · P-28 · Personalizador de leitura (skins)

- **Post:** botão "Personalizar a leitura" com tema, tamanho do texto, largura da coluna e 5 cores de destaque AA; `?skin=` para compartilhar; salvo no navegador. Detalhes e contraste em `docs/leitura-personalizada.md`.

## 02/12/2026 · Relatório de campo padrão, UTM 1.2, sitemaps, entidade única e dependências

- Relatório de campo vira o visual padrão do blog (`atual` passa a ser o Relatório; Jornal e Terminal continuam) (PR #54).
- Botões de compartilhar usam o Padrão de UTM 1.2: `utm_medium=social` (e-mail: `email`), `utm_content=topo|fim`; links antigos com `share` continuam contando (PR #53).
- Rewrites dos sitemaps filhos e `dateModified` pela data de conteúdo (`contentUpdatedAt`) (PR #55; par: backend #64).
- Entidade única do negócio (`#negocio`, `ProfessionalService`) no JSON-LD (PR #57). `PERFIL_EMPRESA_URL` segue vazio.
- Dependências: `lucide-react` 1.82.0 com ícones de marca próprios (PR #62); Tailwind CSS 3.4 para 4.3 (PR #63); grupo "menores" e `jsdom` 31. Teste instável do `useExperiment` corrigido (PR #64).

## 01/12/2026 · P-20261201-09 · Páginas órfãs ganham link interno

- Rodapé com a coluna "Temas" e o link "Pré-diagnóstico gratuito do seu site"; o prerender da home e de `/sobre` linka o pré-diagnóstico e os temas (PR #56).

## 29/11/2026 · P-30 · Modo tutorial do painel (opcional)

- A visão nova do admin (P-27 A) virou o **Modo tutorial do painel**, recurso em Recursos do blog (`/admin/recursos`), global e **desligado por padrão**. Desligado, o painel fica como antes: menu em 3 grupos com os nomes antigos (`ADMIN_MENU_CLASSICO` em `config/adminPages.js`), sem descrições, sem o botão "?", sem o link "Comece aqui" e sem os textos de apoio em Posts, Lixeira e Assinantes. Ligado, vale a visão nova.
- Um só ponto de leitura: `useAdminTutorial()` em `utils/features.js` (só `true` explícito liga). O `Header` busca o estado ao montar; ao confirmar na tela Recursos o menu muda na hora, sem esperar o cache de 1 minuto da API.
- Rotas inalteradas; `/admin/comece-aqui` abre pelo endereço nos dois modos.
- **Deploy: backend antes do front** (a chave `adminTutorial` precisa existir no backend para o `PATCH` ser aceito).
- Testes: menu nos dois estados, `PageHelp`, textos de apoio (`ModoTutorial.test.jsx`), toggle em Recursos e padrão desligado.

## 29/11/2026 · P-28 · Enquete anônima de 1 clique (front)

- Novo: componente `Poll` e `PostPolls`. O texto do post com `<div data-poll="chave"></div>` ganha a enquete, montada por portal, sem mexer no HTML. O JS (import preguiçoso) e a chamada à API só acontecem quando a enquete chega perto da tela (IntersectionObserver). Altura reservada por CSS (só com JavaScript), então o resultado não empurra o texto.
- Voto: botões num grupo (`fieldset`/`legend`), resultado em `aria-live="polite"`, texto "Voto anônimo: guardamos só quantas pessoas escolheram cada opção." Depois do voto: "Você está entre os X% que responderam ‘opção’" (com 20 votos ou mais) ou "Obrigado! O resultado aparece quando houver mais votos." O navegador guarda só a opção escolhida em `localStorage` (`poll:<chave>`), e quem já votou vê o resultado direto. Evento `poll_vote` (`poll_id`, `opcao`) só para quem aceitou os cookies.
- Sem JavaScript: o post não mostra nada no lugar da enquete (o marcador vazio não ocupa espaço). Decisão registrada: a pergunta não entra no prerender.
- Recurso novo "Enquetes" em Liga/desliga do blog (`polls`, padrão ligado).
- Admin: página `/admin/enquetes` (grupo Audiência): cria, edita, liga/desliga e exclui, com total e % por opção, e botão para copiar o código do post.
- Editor do post: botão "Inserir enquete" (nó TipTap `pollBlock`). Sem ele, o TipTap apagaria o `div` ao salvar um post com enquete.
- **Depende do backend (`feat/lab-enquete`, vai antes).** Testes: componente, página do admin, serviço e nó do editor.

## 29/11/2026 · P-28 · Leitura em caminhos (piloto do laboratório)

- Posts com bloco de escolha (`[data-path-choice]`) mostram um caminho por vez: `src/utils/pathReading.js`, import dinâmico só nesses posts (cerca de 1 KB gzip). Esconde os trechos com `hidden`, move o foco para o título do trecho, usa a âncora do endereço (o botão voltar funciona) e traz "Mostrar todos os caminhos". Sem JS, no prerender e com o recurso desligado, o post é um texto normal.
- Eventos `path_choice` (`path_id`, `choice`, `step`) e `path_end` (`path_id`, `ending`, `steps`).
- Recurso "Leitura em caminhos" (`paths`) em Recursos, ligado por padrão. **O backend (`feat/lab-caminhos`) vai antes.**
- Editor: `RichTextEditor/pathExtensions.js` mantém `<section>`, `<div data-path-choice>`, `data-path-*` e `id` de títulos ao salvar no painel.
- `headings.js`: título com o mesmo texto de um id de seção ganha `-2`, para não repetir id.
- Marcação documentada em `docs/laboratorio/02-leitura-em-caminhos.md`. Testes: `pathReading.test.jsx` (11), `pathExtensions.test.js` (4), prerender (1).

## 30/11/2026 · P-32 · WhatsApp correto e origem discreta no pré-diagnóstico

- **WhatsApp corrigido:** o número estava com dígitos trocados (`5555963370494`); o certo é `5555996337049`, ou (55) 99633-7049. Agora vem de uma fonte única, `src/config/contato.js`, usada pelo pré-diagnóstico (React e prerender) e pelo rodapé. O teste `src/config/contato.test.js` trava o número e falha se o errado voltar em `src/`, `api/`, `public/` ou `index.html`.
- **Pré-diagnóstico:** sai da tela o campo "Referência que vai no fim da mensagem". A origem continua indo sozinha, na última linha do WhatsApp e do e-mail, em texto simples: "(vim pelo blog)" ou "(vim pelo blog: como aparecer no google)". O evento `pre_diagnostico_cta` no GA4 continua com `origin_path`. Saem `cleanRef` e `refLine`, e entra `originNote`.
- O Placar do Cockpit passa a descrever o formato novo da linha.

## 29/11/2026 · P-27 A · Admin organizado: 4 grupos, ajuda e Comece aqui

- Menu do admin em 4 grupos: Conteúdo (Posts, Calendário, Séries, Mapa de links, Destaques da home, Lixeira), Audiência (Assinantes, Listas de envio, E-mails, Comentários, Sugestões), Resultados (Hoje, Visão do blog, Métricas) e Operação (Liga/desliga, Segurança, Auditoria). Cada item ganha uma linha de descrição (também no `title`). Rotas inalteradas.
- Rótulos novos: "Séries (Seasons)", "Mapa de links", "Destaques da home", "Listas de envio", "E-mails", "Hoje (Cockpit)", "Visão do blog", "Liga/desliga do blog".
- Botão "?" ao lado do título das telas (`components/Admin/PageHelp`): "Para que serve" e "Quando usar", acessível (`aria-expanded`/`aria-controls`). Textos do menu, da ajuda e do "Comece aqui" em `config/adminPages.js`, fonte única.
- Nova tela `/admin/comece-aqui` (privada, noindex), primeiro item do menu: mapa do painel e o caminho de um post, do rascunho ao acompanhamento.
- Posts, Lixeira e Assinantes ganham uma linha de apoio sob o título.
- Pendente: o "?" em Hoje (`Cockpit.jsx`) e em Métricas (`Metrics.jsx`), que estavam em outras branches.


## 29/11/2026 · P-27 I · Cockpit: rotina não conectada não é atraso

- Rotina que nunca mandou sinal (`neverRan`) deixa de aparecer como "Atrasada" em Hoje e "Nunca rodou" em Automações: as duas telas usam o mesmo rótulo (`jobLabel`, `utils/cockpit.js`), "Não conectada", em tom neutro, com a nota "Ainda não mandou nenhum sinal. Ligar esta rotina é o item C1.". "Atrasada" fica só para quem já deu sinal e parou; "Falhou", "Rodando" e "OK" não mudam.
- Cada rotina mostra "último sinal: há X" (ou "nunca"), "esperado a cada: 15 min / 1 h / 24 h" (`expectedEverySec`, que a API já devolve em Hoje e em Automações) e o link "ver histórico", que abre `/admin/cockpit/automacoes?job=<rotina>`; a aba destaca e foca a rotina do link.
- O resumo do tile conta só o que está ligado: "1 de 4 conectadas · 0 com problema". Rotina não conectada não entra em "com problema".
- Sem mudança no backend. Testes novos em `utils/cockpit.test.js`, `Cockpit.test.jsx` e `CockpitAutomacoesPlacar.test.jsx`.

## 29/11/2026 · P-27 M1 · Métricas que carregam

- Painel Métricas: as chamadas de visão geral e de engajamento têm limite de 20 s (só elas; o resto do app e os uploads seguem como antes). Se falhar ou demorar, aparece o erro em português com o botão "Tentar de novo" em vez de "Carregando métricas…" para sempre.
- Engajamento que falha deixa de sumir em silêncio: aparece o aviso "Não foi possível carregar o engajamento dos leitores." com o mesmo botão, e a visão geral continua na tela.
- Testes: `src/pages/Admin/Metrics.test.jsx` (erro, timeout, nova tentativa, falha só do engajamento) e `src/services/metrics.service.test.js` (timeout só nas duas chamadas). Par do backend (cache de 60 s e consultas sem carregar destinatários). **Backend antes do front.**

## 29/11/2026 · P-28 · Laboratório de experiências: fichas da fase 1

- Novo: `docs/laboratorio/`, com o framework de experimento e 5 fichas (skins de leitura, leitura em caminhos, mapa de leitura, enquetes anônimas e calculadoras). Cada ficha traz hipótese, métricas e eventos, como medir, custo de desempenho, riscos, critério de sucesso e esforço.
- Recomendação para o piloto: a calculadora de custo por venda (post de 28/12) e a leitura em caminhos.
- Sem mudança de código.

## 28/11/2026 · P-18 · Links entre blog, portfólio e catálogo

- Menu (desktop e celular) e rodapé ganham "Serviços" → `https://servicos.marck0101.com.br`. No desktop o link fica no dropdown "Mais" (que agora sempre existe), fora do `<nav>` de categorias, que rola e cortava o link em telas largas; teste garante que não volta a ficar dentro dele. O prerender só renderiza o logo no cabeçalho e não tem rodapé, então nada a mudar lá.
- `/sobre` (React e prerender, mesmo `ABOUT_HTML`) linka `marck0101.com.br/portfolio`, `marck0101.com.br/about` e o catálogo.
- Fim do post: bloco "Quer isso no seu negócio?" com todos os serviços do tema do post (`post.cluster`, mapa de `utils/clusterServices.js`, o mesmo do React e do prerender). Tema sem serviços (`seguranca-na-diretoria`) ou post sem tema: sem bloco. Substitui o link único "Serviço relacionado". Cliques seguem no evento `service_click`.
- JSON-LD: `Person.sameAs` com portfólio, catálogo e blog (com barra final); `Person.worksFor` e novo nó `ProfessionalService` `https://servicos.marck0101.com.br/#negocio` (name, url, founder → `#person`) nos grafos do blog.
- Sem UTM nos links internos. GA4 do blog: sem linker/cross-domain no código (fica no painel do GA4).

## 28/11/2026 · P-16 · /pre-diagnostico: título "O que isto é"

- O título da seção antes de "Peça o seu" deixa de ser "O que isto não é" (o "não" junto dos ✓ "Sem custo." dava a leitura contrária). A troca vale para a página e para o HTML pré-renderizado (`api/prerender.js`). Os itens não mudam. O texto não aparece em FAQ, JSON-LD, metadados nem testes; catálogo, LP e posts não têm a frase.

## 28/11/2026 · Slug em português na prévia do editor

- `&` vira "e", `R$` vira "reais" e `%` vira "por cento", igual ao backend (contrato `slug-cases.json`, mesmo hash). Só afeta slugs novos.

## 28/11/2026 · DUP-05 · Regras repetidas: o front exibe o que a API calcula

- Situação do envio, rótulo do público, tempo de leitura do post e link do LinkedIn passam a vir da API (`statusKey`, `audienceLabel`, `readingMinutes`, `linkedinArticleUrl`). A conta local fica só como reserva se o campo faltar (deploy, cache) e, no editor, para o slug ainda não salvo (prévia do slug e do link).
- `slugFromTitle` sai de `utils/linkedin.js` e do `PostEditor` para `utils/slug.js` (uma só função no front).
- Teste de contrato: `src/utils/contracts/slug-cases.json` e `regras-cases.json` são os mesmos do backend (mesmo hash); cada lado testa a própria função contra eles. **Depende do backend (DUP-05): publicar o backend primeiro.**

## 28/11/2026 · MAP-02 · Sugestão de link interno no editor

- Novo painel "Links internos sugeridos" abaixo do editor de texto: até 5 posts publicados com tags em comum que o texto ainda não linka. Um clique insere o link (trecho selecionado vira a âncora; sem seleção entra "Leia também: <título>" no fim). Usa as tags e o texto da tela, salvos ou não. **Depende do backend (`POST /api/content-map/suggestions`): publicar o backend primeiro.**


## 27/11/2026 · Sprint R4 · Placar do conteúdo

- Pré-diagnóstico: o cartão em post/home leva `?de=/blog/<slug>`; a página mostra um campo editável de referência e a mensagem (WhatsApp e e-mail) termina com `[ref: blog-<slug>]`. O evento GA4 `pre_diagnostico_cta` (e `pre_diagnostico_card_click`) ganha `origin_path`. Só slug de página do blog: sem query string, sem dado pessoal, até 70 caracteres; origem inválida é ignorada. Registrar `origin_path` como dimensão de evento no GA4.
- Placar (admin): aviso "Search Console: aguardando acesso" (sem número) e nota sobre a origem dos pedidos; números de e-mail aparecem sozinhos. **Depende do backend (R4) para as linhas de aberturas e cliques.**
- Não guarda pedido em lugar nenhum: o pedido sai por WhatsApp/e-mail.

## 27/11/2026 · Sprint R5 · Experimentos no site

- Novo: `useExperiment(alvo)` sorteia a variante de texto do botão do pré-diagnóstico, só com consentimento de cookies; escolha guardada por experimento; revogar apaga e volta ao texto padrão.
- GA4: `experiment_impression` e `experiment_id`/`variant_id` no clique (registrar as duas dimensões de evento no GA4; ver README).
- Admin Experimentos: campos "Espaço do site", chave e 2 a 4 textos. **Depende do backend (R5) já publicado.**

## 27/11/2026 · Sprints C5 e C3 · Automações e Placar

- Novo: `/admin/cockpit/automacoes` (estado, última execução, 10 últimas execuções e duração de cada rotina; texto e símbolo, sem semáforo).
- Novo: `/admin/cockpit/placar` (10 números da semana, meta semanal editável, 13 semanas, "abaixo/na meta/acima" em texto).
- Sub-navegação do Cockpit: Hoje | Placar | Automações | Experimentos | Links. **Backend antes do front.**

## 27/11/2026 · Sprint R6 · Capa automática nos cards

- `GeneratedCover` troca o degradê por categoria pela capa automática da API (`<img>` 1200x630, tema claro/escuro). Se falhar, bloco liso no padrão Relatório (papel, traço tijolo, Plex Mono, Fraunces).
- Página do post mostra a capa automática quando não há capa própria.
- Novo `autoCoverUrl(post, tema)` em `src/seo/site.js`; `postImage` usa ele. Detalhes: `docs/CAPAS.md`.

## 27/11/2026 · Sprint R6 · Capa automática

- Novo: `postImage(post)` em `src/seo/site.js`. Capa própria sempre vale; sem capa, og:image, twitter:image e JSON-LD apontam para a capa automática 1200x630 da API (`/api/posts/slug/:slug/cover.png`).
- Usado no prerender (`api/prerender.js`) e na página do post (`Post.jsx`, via `SEO`).
- Texto alternativo (`og:image:alt`) só é enviado quando existe capa própria.
- Depende do PR do backend com o endpoint. Decisões e uso: `docs/CAPAS.md`.
