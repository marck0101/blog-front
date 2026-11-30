# Ficha 2 · Leitura em caminhos: o livro-jogo

**Ideia:** num post-piloto, o leitor escolhe uma hipótese ("o custo por lead subiu: foi o criativo (A) ou o público (B)?") e vai para trechos diferentes, que convergem para o mesmo aprendizado.

**Piloto sugerido:** o post "pensar fora da caixa: testar, documentar e medir", que conta o próprio experimento.

## Como funciona sem quebrar SEO e acessibilidade

- **Todo o conteúdo de todos os caminhos fica no HTML do post**, em seções com id: `#caminho-a`, `#caminho-b`, `#final`. O Google e o leitor de tela leem tudo, na ordem. Sem JS, o post é um texto normal, com links "se você acha que foi o criativo, vá para A".
- **Com JS**, o post mostra só o trecho da escolha atual e esconde os outros com `hidden`, que o leitor de tela respeita. As escolhas são `<a href="#caminho-a">` de verdade. O botão voltar do navegador funciona, e o foco vai para o título do trecho.
- **No editor do painel:** um bloco "escolha" com 2 ou 3 opções, cada uma apontando para o id de uma seção. O sanitizador do backend já aceita links com âncora, mas é preciso confirmar se ele também aceita `id` nas seções.
- Um "mostrar tudo" no fim, para quem quer ler os outros caminhos.

## Hipótese

Escolher o caminho prende a atenção (H1) e dá vontade de mandar para alguém "ver o que você escolheria" (H3).

## Métricas

| Tipo | Métrica |
|---|---|
| Principal | Tempo engajado por visualização do post-piloto × a média dos 3 posts mais parecidos (mesmo tema e mesmo tamanho), no mesmo período |
| Uso | `path_choice` (`path_id`, `choice`, `step`) e `path_end` (`path_id`, `ending`, número de passos); a fatia de visualizações que faz pelo menos uma escolha |
| Conclusão | Taxa de `post_read` do piloto × controles |
| Compartilhamento | `share` do piloto × controles; visitas com `utm_medium=share` |
| Proteção | Saída do post na primeira escolha: se muita gente sai ali, a escolha confunde |

**Dimensões no GA4:** `path_id`, `choice` e `ending`.

## Como medir

1. Escolher os 3 posts de controle e anotar 4 semanas de linha de base.
2. Publicar o piloto e comparar as 4 semanas seguintes.
3. Como o volume é baixo, a conclusão é qualitativa e fica registrada na ficha.

## Custo de desempenho

- Quase zero: são HTML e âncoras, e o JS é um script pequeno (< 3 KB) que só roda em post com o bloco "escolha".
- O LCP não muda, porque o primeiro trecho aparece sem esperar o JS. O CLS também não, porque esconder trechos abaixo da dobra não mexe no que já está na tela.

## Riscos

- **Conteúdo duplicado entre os caminhos:** os trechos precisam ser diferentes de verdade, senão o post fica repetitivo para quem lê tudo.
- **Confusão:** o leitor pode não entender que há caminhos. A primeira escolha explica em 1 frase ("escolha a sua hipótese; dá para ver as outras no fim").
- **Escrever dá mais trabalho:** um post com caminhos leva mais tempo para escrever. Por isso é um piloto, não um padrão.
- **Snippet do Google:** o Google pode mostrar um trecho de um caminho no resultado da busca. A resposta direta e a introdução continuam no topo, iguais para todos.

## Critério de sucesso

- Pelo menos **40% das visualizações** fazem a primeira escolha.
- Pelo menos **25%** chegam a um final.
- O tempo engajado do piloto fica **+20% ou mais** acima da média dos controles.
- O `share` do piloto não fica abaixo dos controles.

Se menos de 20% escolherem, o formato fica só como experiência registrada, e o resultado vira post do mesmo jeito.

## Esforço e dependências

- **M:**
  - o bloco "escolha" no editor (TipTap) e o script no post, com testes de teclado, leitor de tela e sem JS;
  - conferir se o sanitizador aceita `id` nas seções e `hidden`.
- Precisa do texto do post-piloto com os caminhos. O Claude Code escreve, com as regras da skill `post-blog-marck0101`.
