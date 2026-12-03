# Ficha 4 · Enquetes anônimas de 1 clique

**Ideia:** uma pergunta no meio do post, como "Você já usa UTM nas campanhas?", com as opções Sim, Às vezes e Não. Depois do voto, o leitor vê algo como "você está entre os X% que…".

## Como fica sem dado pessoal (LGPD)

- **O servidor grava só a contagem agregada por opção** (`poll_id`, `opcao`, `total`). Não grava IP, cookie de identificação, user-agent nem hora de cada voto.
- **Repetição:**
  - **No navegador:** o `localStorage` guarda "já votei nesta enquete", e só isso.
  - **No servidor:** um rate limit por IP com hash curto (HMAC) e validade de minutos, como o que já existe para comentários e sugestões. O hash serve só para barrar abuso e expira sozinho. Ele não fica junto do voto.
- O texto ao lado da enquete explica isso: "Voto anônimo: guardamos só quantas pessoas escolheram cada opção."
- Como não há dado pessoal nem rastreamento, **o voto não depende do aceite de cookies**. O evento `poll_vote` do GA4 só sai para quem aceitou.

## Hipótese

Responder uma pergunta tira o leitor do modo "rolar" e prende a atenção (H1). Ver "você está entre os X%" dá vontade de mostrar para alguém (H3).

## Métricas

| Tipo | Métrica |
|---|---|
| Principal | Taxa de voto: votos ÷ visualizações do post (pelo contador da API, que conta todos) |
| Atenção | Tempo engajado dos posts com enquete × os mesmos posts nas 4 semanas anteriores |
| Uso | `poll_vote` (`poll_id`, `opcao`) para quem aceitou os cookies |
| Compartilhamento | `share` dos posts com enquete × antes |
| Proteção | Saída do post logo depois da enquete |

**Dimensões no GA4:** `poll_id` e `opcao`.

**Painel no admin:** os resultados por post e por enquete, com o total de votos e a % de cada opção. São só números.

## Como medir

1. Colocar enquetes em 3 posts com tráfego estável.
2. Comparar com as 4 semanas anteriores desses mesmos posts.

## Custo de desempenho

- A enquete fica abaixo da dobra. O JS (< 3 KB) e a chamada à API só acontecem quando ela aparece na tela (IntersectionObserver).
- **Sem JS:** o post mostra a pergunta com o texto "ative o JavaScript para votar", ou não mostra nada. Ainda falta decidir qual dos dois.
- A altura é reservada (CSS), então o resultado não empurra o texto e o CLS fica em 0.

## Riscos

- **Votos falsos:** como não há identificação, alguém determinado pode votar várias vezes. O rate limit segura o abuso grosseiro. Por isso **o resultado nunca é apresentado como pesquisa**: o texto diz "entre os leitores que votaram aqui".
- **Poucos votos:** "você está entre os 100%" com 1 voto é estranho. A % só aparece a partir de 20 votos; antes disso, aparece "obrigado, o resultado aparece quando houver mais votos".
- **Pergunta tendenciosa:** as opções precisam ser neutras. Não pode ser "Você ainda não usa UTM?".

## Critério de sucesso

- Pelo menos **8% das visualizações** votam.
- O tempo engajado dos posts com enquete **não cai** e, de preferência, sobe 10%.
- Nenhum incidente de abuso que exija apagar votos.

## Esforço e dependências

- **M:**
  - no backend, o modelo `poll` com contagem, `POST /api/polls/:id/vote` com rate limit, `GET` do resultado e o painel no admin;
  - no front, o bloco no editor e o componente no post;
  - testes de contagem, rate limit, sem PII e acessibilidade.
- 2 PRs: backend primeiro.
