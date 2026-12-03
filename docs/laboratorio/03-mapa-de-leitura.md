# Ficha 3 · Mapa de leitura público

**Ideia:** uma versão pública do "Mapa" do admin, com temas, pilares e posts interligados, "comece aqui", "leia depois" e o progresso do leitor: o que ele já leu, guardado no navegador, sem login.

## O que já existe

- O Mapa do admin (`/admin/mapa`), que mostra as ligações entre os posts, os órfãos e os links quebrados, a partir de `content-map`.
- Os temas (clusters) e as seasons, com páginas públicas.
- O histórico de leitura no navegador (`readingHistory`), com os selos "Lido" e "42% lido" e a prateleira "continue lendo".
- O `llms.txt` e o sitemap com tudo o que é público.

## O que seria novo

- Uma página `/mapa` (ou `/comece-aqui`), indexável, com HTML de verdade: cada tema tem uma lista de posts em ordem de leitura, com o pilar no topo, e as ligações aparecem como "depois deste, leia…".
- Um **SVG leve opcional** com os temas como "estações" e os posts como "paradas", como um mapa de metrô. O SVG é só enfeite: a lista é que carrega o conteúdo, para o Google e para o leitor de tela.
- O progresso por tema: "você leu 3 de 7", com os selos que já existem. Fica só no navegador e não vai para nenhum servidor.
- Um "comece aqui" para quem chega pela primeira vez, com 3 posts escolhidos pelo Marcos.

## Hipótese

Um mapa claro leva o leitor a mais um post (H1). Uma página que organiza o tema todo ganha links e buscas por "guia de…" (H2).

## Métricas

| Tipo | Métrica |
|---|---|
| Principal | Páginas por sessão e `internal_link_click` de quem visitou `/mapa` × quem não visitou; a fatia de sessões que, a partir do mapa, abre um post |
| Uso | `map_click` (`map_target`: tema, post ou comece-aqui) |
| Indicação | Impressões e cliques de `/mapa` no Search Console; visitas por referência para `/mapa` |
| Retorno | Visitantes que voltam e usam o mapa (o GA4 separa novo de recorrente) |
| Proteção | LCP de `/mapa` no celular ≤ 2,5 s |

**Dimensão no GA4:** `map_target`.

## Como medir

1. Linha de base: páginas por sessão no blog todo, nas 4 semanas anteriores.
2. Publicar `/mapa`, pôr o link no menu e no fim de cada post ("ver o mapa deste tema") e comparar.

## Custo de desempenho

- É uma página própria, que não pesa nos posts.
- A lista vem do prerender. O SVG é inline e simples, sem biblioteca de grafo (o admin usa uma, e ela não pode vir para cá).
- O progresso lê o `localStorage` depois de pintar, então não mexe no LCP.

## Riscos

- **Desatualizar:** o mapa sai do mesmo dado do admin e do sitemap, sem lista manual, a não ser o "comece aqui".
- **Página fina para o Google:** cada tema precisa de 1 ou 2 frases de explicação, não só links.
- **Mapa bonito e inútil:** se o SVG for complexo, ninguém usa. Por isso a lista vem primeiro.

## Critério de sucesso

- Quem passa pelo mapa abre **+1 post por sessão** em relação a quem não passa (lembrando que é um público mais curioso).
- Pelo menos **3% das sessões** visitam `/mapa` depois de 4 semanas.
- O Search Console mostra impressões para `/mapa` em 8 semanas.

## Esforço e dependências

- **M:** a página, o endpoint público do mapa (só posts publicados, sem dado interno do admin) e os testes de acessibilidade e de prerender.
- O Cowork desenha o SVG no estilo do guia. O Marcos escolhe os 3 posts do "comece aqui".
