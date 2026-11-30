# Ficha 1 · Skins de leitura: o "player" do blog

**Ideia:** o leitor monta a aparência da leitura e pode compartilhar o post com a skin dele.

## O que já existe

- 3 estilos: Visual atual, Jornal (sempre papel claro) e Terminal BBS (sempre escuro).
  - O estilo fica salvo no navegador (`src/utils/skin.js`) e é aplicado antes de pintar a página (`public/theme-init.js`).
  - O CSS é `public/skins/raiz.css`, com ~20 KB. As fontes são baixadas só para o estilo em uso: ~190 KB no Jornal e ~50 KB no Terminal.
- O seletor `SkinToggle` e a faixa `TerminalOffer`, com os eventos `skin_toggle` e `terminal_offer`.
- O tema claro/escuro no visual atual.

## O que seria novo

- Um **personalizador** com:
  - tema: claro, escuro, papel, alto contraste, mais os 2 de época;
  - fonte: a do site ou uma serifada, entre as que já estão no repositório;
  - tamanho do texto (4 passos) e largura da coluna (estreita, média e larga);
  - cor de destaque: 5 opções que passam no contraste AA.
- Tudo com CSS variables no `<html>`, salvo no `localStorage`.
- **Link compartilhável `?skin=`**, em formato curto e legível (ex.: `?skin=papel-serif-g-estreita-verde`). Quem abre vê o post com aquela skin só naquela visita, e o leitor só guarda se clicar em "usar esta skin".
- **Moldura retrô original, opcional**: uma borda e um "painel" de player desenhados pelo Cowork no estilo do guia do Figma. Nunca copiar skin, marca ou personagem de terceiros.

## Hipótese

O leitor que personaliza fica mais tempo no post (H1) e, por ter algo "seu" para mostrar, compartilha mais (H3).

## Métricas

| Tipo | Métrica |
|---|---|
| Principal | Tempo engajado por visualização de quem abriu o personalizador × quem não abriu, nos mesmos posts e no mesmo período |
| Uso | `skin_open` (abriu o personalizador), `skin_change` (com `skin_part`: tema, fonte, tamanho, largura ou cor) e `skin_share` (copiou o link) |
| Compartilhamento | Visitas com `?skin=` e `share` por canal nos posts |
| Proteção | LCP, CLS e INP no celular iguais aos de hoje; nenhuma reclamação de leitura |

**Dimensões no GA4:** `skin_part` e `skin_value`.

**Viés conhecido:** quem personaliza já é um leitor mais engajado. A comparação "abriu × não abriu" exagera o efeito. Por isso o critério principal é **antes e depois no blog todo**, e o "abriu × não abriu" só serve de pista.

## Como medir

1. Linha de base: 4 semanas de `skin_toggle`, que diz quantos leitores já trocam de estilo, e o tempo engajado médio do blog.
2. Ligar o personalizador como recurso em "Recursos".
3. Comparar as 4 semanas seguintes.

## Custo de desempenho

- **Zero no LCP, se for feito assim:** o botão do personalizador é HTML e CSS. O JS do painel e o CSS dos temas novos só são baixados quando o leitor clica (import dinâmico).
- **A skin salva precisa ser aplicada antes de pintar**, no `theme-init.js`, que já faz isso para o tema. São só algumas variáveis CSS, sem arquivo extra, e é o que evita o "piscar".
- **Fontes extras só quando escolhidas.** Nenhuma fonte nova no carregamento padrão.
- **Orçamento:** no máximo +2 KB no `theme-init.js` e 0 KB no bundle inicial. O painel carregado sob demanda fica abaixo de 15 KB gzip.

## Riscos

- **Contraste:** cores livres quebram a acessibilidade. Por isso só há opções prontas, todas testadas no AA.
- **Conflito com o tema escuro e os estilos de época:** a regra atual diz que estilo de época não tem tema escuro, e o personalizador precisa respeitar isso.
- **Tela do post sem JS:** sem JS, vale o visual padrão. O `?skin=` não faz nada nesse caso, e está tudo bem.
- **Excesso de opções:** mais de 5 controles cansa. O painel começa com 4 combinações prontas e um "personalizar".

## Critério de sucesso

Depois de 4 semanas:
- pelo menos **5% dos leitores com consentimento** abrem o personalizador;
- o tempo engajado médio do blog **não cai**;
- quem usa fica **+15%** no post em relação a quem não usa, lembrando do viés acima;
- **pelo menos 1 compartilhamento por semana** com `?skin=`.

Se a abertura ficar abaixo de 2%, o personalizador sai, e os estilos atuais ficam.

## Esforço e dependências

- **M:** 1 PR no front, com testes do parser do `?skin=`, do contraste e do teclado.
- O Cowork desenha a moldura e as 4 combinações prontas no guia do Figma.
