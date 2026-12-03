# Laboratório de experiências do blog

Pedido P-20261129-28, de 29/11/2026, a partir de uma ideia do Marcos: os players dos anos 2000, com skins personalizáveis, e os livros-jogo de detetive. Esta é a **fase 1, de desenho e medição, sem código.** Cada experimento tem uma ficha com hipótese, métrica, como medir, custo de desempenho, riscos e critério de sucesso. O Marcos escolhe 1 ou 2 para o piloto.

## As hipóteses do Marcos

| # | Hipótese | Onde se mede |
|---|---|---|
| H1 | Uma experiência fora do comum **aumenta a atenção** | GA4: tempo engajado por visualização, `post_read` e rolagem |
| H2 | Mais atenção traz **mais indicações orgânicas** | Search Console (cliques e posição dos posts testados) e visitas por referência |
| H3 | Leitores **compartilham mais** | Contador `share` da API (anônimo, por canal) e visitas com `utm_medium=share` |

A H2 é a mais lenta de medir, porque o Search Console leva semanas para refletir uma mudança. Enquanto a página "Aquisição" do P-27 (item B) não existir, esses números vêm da exportação do Cowork.

## Fichas

| # | Experimento | Testa | Esforço | Custo de desempenho | Ficha |
|---|---|---|---|---|---|
| 1 | Skins de leitura (personalizador) | H1, H3 | M | Zero no LCP se o CSS extra só carregar quando o leitor abre o personalizador | [01-skins.md](01-skins.md) |
| 2 | Leitura em caminhos (livro-jogo) | H1, H3 | M | Quase zero: HTML puro com âncoras | [02-leitura-em-caminhos.md](02-leitura-em-caminhos.md) |
| 3 | Mapa de leitura público | H1, H2 | M | Baixo, numa página própria fora do post | [03-mapa-de-leitura.md](03-mapa-de-leitura.md) |
| 4 | Enquetes anônimas de 1 clique | H1, H3 | M (API e painel) | Baixo: JS só quando a enquete aparece na tela | [04-enquetes.md](04-enquetes.md) |
| 5 | Calculadoras e simuladores | H1, H2 | P para o 1º, depois reaproveitado | Baixo: JS só quando a calculadora aparece na tela | [05-calculadoras.md](05-calculadoras.md) |
| 6 | Framework de experimento | todas | P | Nenhum | esta página, abaixo |

**O que o blog já tem e o laboratório reaproveita:**
- 3 estilos de época (Visual atual, Jornal e Terminal) em `src/utils/skin.js` e `public/skins/raiz.css`, com o evento `skin_toggle`;
- histórico de leitura no navegador, sem conta (`src/utils/readingHistory.js`), com os selos "Lido" e "42% lido";
- sorteio de variantes A/B com consentimento (`useExperiment`, `GET /api/experiments/ativos`);
- compartilhamento com UTM e contador anônimo (`src/utils/share.js`);
- o "Mapa" do admin (`/admin/mapa`), que liga os posts;
- recursos que ligam e desligam no admin, no item "Recursos";
- os eventos `post_read`, `internal_link_click`, `toc_click`, `related_click` e `resume_reading`.

## Recomendação para o piloto

1. **Calculadora de custo por venda (ficha 5)** no post do WhatsApp de 28/12. É o "ensinar fazendo" mais direto e o de menor risco. O componente serve também para o simulador de leads do P-27 (item D) e para a DRE.
2. **Leitura em caminhos (ficha 2)** no post "pensar fora da caixa: testar, documentar e medir". É o experimento mais diferente dos 5, o que melhor testa a H1, e o próprio post conta o experimento.

As skins (ficha 1) já existem em parte. Antes de construir o personalizador, vale olhar 4 semanas de `skin_toggle`: se quase ninguém troca de estilo hoje, o personalizador fica para depois.

## 6 · Framework de experimento

Vale para todas as fichas.

1. **Antes de ligar:**
   - escrever a ficha, com hipótese, métrica principal, 1 ou 2 métricas de proteção, período e critério de sucesso;
   - registrar a linha de base: as 4 semanas anteriores, nos mesmos posts ou em posts parecidos.
2. **Como comparar:**
   - **Antes e depois** no mesmo post, por padrão, porque o blog ainda tem pouco volume;
   - **A/B com `useExperiment`** só quando houver pelo menos ~300 visualizações com consentimento por variante no período. Abaixo disso, a diferença é ruído.
   - Sempre com um post de controle parecido, sem a novidade, no mesmo período. Assim, a sazonalidade e os e-mails do período não contam como resultado.
3. **Métricas:**
   - **Principal (atenção):** tempo engajado médio por visualização, do GA4, e a taxa de `post_read` sobre `page_view` no post.
   - **Rolagem:** a medição otimizada do GA4 só registra 90%. Se faltar detalhe, um evento próprio em 25, 50 e 75% fica como opção.
   - **Proteção (não pode piorar):** LCP, INP e CLS no celular (Lighthouse e CrUX, quando houver), e a taxa de saída do post.
   - **Indicação e compartilhamento:**
     - `share` por canal (contador da API, que não precisa de consentimento por ser anônimo);
     - visitas com `utm_medium=share`;
     - visitantes que voltam;
     - cliques orgânicos no Search Console.
4. **Período:** pelo menos 4 semanas, ou até atingir o volume mínimo.
5. **Consentimento:** os eventos do GA4 só saem de quem aceitou os cookies (`analyticsAllowed`), então o GA4 mede uma amostra. Os contadores anônimos da API (enquete e `share`) contam todo mundo.
6. **Dimensões no GA4:** o Marcos registra uma vez em Administrador > Definições personalizadas > Dimensões personalizadas, com escopo "Evento". As de cada ficha estão na própria ficha.
7. **Depois:**
   - anotar o resultado na ficha, mesmo quando der errado: o que se esperava, o que aconteceu e o que fica;
   - **o resultado vira post:** "testei algo incomum no blog: o que aconteceu".
8. **Regras do pedido:**
   - um PR por experimento, com testes;
   - acessível por teclado e leitor de tela;
   - o post continua legível sem JS;
   - nenhum dado pessoal;
   - cada experimento entra como recurso desligável em "Recursos";
   - o merge é do Marcos.

**Tom em todas as peças:** "olha o que dá para fazer" e "queria ter conhecido isso antes". Nunca "está com os dias contados" ou "você está perdendo tempo".
