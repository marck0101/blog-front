# Ficha 2 · Leitura em caminhos: o livro-jogo

**Ideia:** num post-piloto, o leitor escolhe uma hipótese ("o custo por lead subiu: foi o criativo (A) ou o público (B)?") e vai para trechos diferentes, que convergem para o mesmo aprendizado.

**Piloto sugerido:** o post "pensar fora da caixa: testar, documentar e medir", que conta o próprio experimento.

## Como funciona sem quebrar SEO e acessibilidade

- **Todo o conteúdo de todos os caminhos fica no HTML do post**, em seções com id: `#caminho-a`, `#caminho-b`, `#final`. O Google e o leitor de tela leem tudo, na ordem. Sem JS, o post é um texto normal, com links "se você acha que foi o criativo, vá para A".
- **Com JS**, o post mostra só o trecho da escolha atual e esconde os outros com `hidden`, que o leitor de tela respeita. As escolhas são `<a href="#caminho-a">` de verdade. O botão voltar do navegador funciona, e o foco vai para o título do trecho.
- **No editor do painel:** um bloco "escolha" com 2 ou 3 opções, cada uma apontando para o id de uma seção. O sanitizador do backend já aceita links com âncora, mas é preciso confirmar se ele também aceita `id` nas seções.
- Um "mostrar tudo" no fim, para quem quer ler os outros caminhos.

## Como escrever (implementado em 29/11/2026)

Marcação no HTML do post. O editor do painel (TipTap) preserva estes blocos e o backend aceita os atributos (R-HTML-05).

```html
<div data-path-choice="p1" data-path-step="1"><p><strong>Qual é a sua hipótese?</strong></p><ul><li><a href="#caminho-a">O criativo cansou</a></li><li><a href="#caminho-b">O público mudou</a></li></ul></div>
<section id="caminho-a" data-path="p1" data-path-branch="a"> ... <p><a href="#final">Ir para o que aprendemos</a></p></section>
<section id="caminho-b" data-path="p1" data-path-branch="b"> ... </section>
<section id="final" data-path="p1" data-path-end="final"> ... </section>
```

- `id` e `data-path-*` só aceitam `[a-z0-9-]{1,40}`; qualquer outro valor é removido ao salvar.
- Ordem obrigatória: introdução, **bloco de escolha**, trechos. Os trechos ficam abaixo da escolha, porque é o que é escondido depois que a página carrega. Assim, o que está na tela não se mexe (sem CLS). Evite pôr acima da escolha conteúdo que dependa dos trechos.
- Os títulos (`h2`/`h3`) dentro dos trechos ganham id automático como em qualquer post. O id escrito à mão numa seção tem prioridade: um título com o mesmo texto vira `caminho-a-2`.
- Cada trecho começa com um `h2` ou `h3`: é para ele que o foco vai. A primeira escolha deve explicar em 1 frase como funciona.
- Eventos (GA4, com consentimento): `path_choice` (`path_id`, `choice` = `data-path-branch`, `step` = `data-path-step` do bloco, ou o número de escolhas feitas) e `path_end` (`path_id`, `ending` = `data-path-end`, `steps`).

### Como se comporta

- **Sem JS, com o recurso desligado em Recursos (`paths`), no prerender (`api/prerender.js`) e nos mecanismos de busca:** todo o conteúdo, na ordem, e as escolhas são links de âncora normais.
- **Com JS** (`src/utils/pathReading.js`, import dinâmico só em post com `[data-path-choice]`, cerca de 1 KB gzip): mostra a introdução e a escolha, e esconde os trechos com `hidden`. Escolher mostra só aquele trecho, esconde a escolha, move o foco para o primeiro título do trecho (`tabindex="-1"`) e grava a âncora no endereço, então o botão voltar devolve a escolha. Endereço com `#caminho-b`, ou âncora de um título dentro de um trecho (sumário), abre o trecho certo. O botão "Mostrar todos os caminhos" aparece depois da primeira escolha e mostra tudo.
- Leitor de tela: trechos escondidos não são lidos; o foco vai para o título, então não precisa de `aria-live`. "Mostrar todos" restaura tudo.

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
