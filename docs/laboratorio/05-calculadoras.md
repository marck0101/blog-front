# Ficha 5 · Calculadoras e simuladores

**Ideia:** um componente reutilizável para os posts, com entradas, a fórmula visível, o resultado e um botão "copiar resultado". É o "ensinar fazendo" da skill `post-blog-marck0101`: o post ensina, e a peça deixa o leitor fazer a conta dele.

## Primeiros candidatos

| Calculadora | Post | Entradas | Fórmula |
|---|---|---|---|
| **Custo por venda** (piloto) | WhatsApp, 28/12 | Verba do anúncio, conversas, vendas | Custo por conversa = verba ÷ conversas; custo por venda = verba ÷ vendas |
| Simulador de leads | Post de tráfego e P-27 (item D, interno) | Verba, CPC, taxa de conversão do site e do WhatsApp, taxa de fechamento | Cliques = verba ÷ CPC; leads = cliques × conversão; vendas = leads × fechamento, em faixa baixa, média e alta |
| DRE simples | Post futuro | Receita, custos variáveis, custos fixos, impostos | Margem de contribuição, resultado e margem % |

## Como funciona

- Um bloco "calculadora" no editor, com um `id` de uma lista fechada (`custo-por-venda`, `simulador-leads`, `dre-simples`). **O post não guarda fórmula livre, então não há código vindo do texto.**
- As fórmulas ficam no front, em `src/utils/calculadoras/`, como funções puras e com testes.
- A fórmula fica escrita ao lado do resultado ("verba ÷ vendas = 120 ÷ 4"), para ensinar e não só dar o número.
- "Copiar resultado" copia um texto curto com as entradas e os resultados, sem link de rastreio.
- **Nada vai para o servidor.** As contas rodam no navegador, e os valores digitados não são enviados nem guardados.
- **Sem JS:** aparecem a fórmula e um exemplo resolvido em texto, o que continua sendo conteúdo útil para o Google.
- **Moeda:** a calculadora aceita R$ digitado pelo leitor, porque é a conta dele. O texto do post continua sem valores absolutos de cliente.

## Hipótese

Quem faz a própria conta fica mais tempo no post (H1) e volta a ele quando precisa refazer a conta, o que gera visitas recorrentes e buscas pelo nome da calculadora (H2).

## Métricas

| Tipo | Métrica |
|---|---|
| Principal | Taxa de uso: `interactive_use` ÷ visualizações do post (só quem aceitou os cookies) |
| Atenção | Tempo engajado do post × as 4 semanas anteriores do mesmo post |
| Retorno | Visitantes que voltam ao post; buscas como "calculadora custo por venda" no Search Console |
| Uso | `interactive_use` (`calc_id`, `acao`: calcular ou copiar). Só o uso; os valores digitados nunca vão para o GA4 |
| Proteção | LCP e INP do post no celular |

**Dimensões no GA4:** `calc_id` e `acao`.

## Como medir

Antes e depois, no post do WhatsApp (28/12). Como o post é novo, a linha de base são os 3 posts da mesma série de mídia paga.

## Custo de desempenho

- O componente (< 5 KB gzip) é carregado com import dinâmico só quando o bloco aparece na tela.
- Altura reservada, então o CLS fica em 0.
- O cálculo é feito na hora, em funções puras. Sem biblioteca de gráfico no piloto: a faixa baixa, média e alta usa barras em CSS.

## Riscos

- **Número enganoso:** um simulador com taxas inventadas pode parecer promessa. As taxas padrão vêm marcadas como "exemplo, troque pelos seus números", e o texto diz que é uma estimativa.
- **Entrada errada:** divisão por zero e campo vazio. A calculadora valida e mostra "preencha as vendas para ver o custo por venda".
- **Acessibilidade:** campos com `label`, resultado em `aria-live="polite"` e navegação por teclado.

## Critério de sucesso

- Pelo menos **10% das visualizações com consentimento** usam a calculadora.
- O tempo engajado do post fica **+15%** acima da média da série.
- Pelo menos **1 "copiar resultado" por semana**.

Se der certo, o componente vira padrão para os posts que ensinam uma conta.

## Esforço e dependências

- **P** para o piloto: o componente, as fórmulas do custo por venda com testes, o bloco no editor e a validação no sanitizador do backend (ele precisa aceitar o bloco com `data-calc`).
- As próximas calculadoras são **P** cada uma.
- O texto do post de 28/12 ganha 1 parágrafo apresentando a calculadora. Como o post já está agendado, isso entra pelo painel, com o OK do Marcos.
