// Texto de apresentação das páginas de tema e de season (P-20261217-09). Uma fonte só para o React
// (ClusterPage.jsx e SeasonPage.jsx) e para o api/prerender.js, como em about.js.
// HTML estático e confiável, escrito aqui. Tema ou season sem texto: a página sai como antes.
//
// Regra 4 do BRAND.md: número só com fonte e período. Os dados vêm dos posts do blog ou da fonte
// linkada ao lado (páginas lidas em 17/12/2026).

const TEMAS = {
  "trafego-pago-medido": `
  <h2>O que é tráfego pago medido</h2>
  <p>Tráfego pago é anúncio no Google Ads ou no Meta Ads (Facebook e Instagram) para trazer cliente. Medido quer dizer que, antes de ligar a campanha, você já decidiu o que conta como resultado e consegue ver qual anúncio trouxe cada contato. No Google Ads, esse resultado se chama conversão: é você quem escolhe a ação que considera valiosa, como uma compra, uma inscrição ou uma chamada (<a href="https://support.google.com/google-ads/answer/1722022?hl=pt-BR">Ajuda do Google Ads</a>).</p>
  <p>Para um negócio local, a ação costuma ser a conversa no WhatsApp com pedido de orçamento. Curtida e alcance ajudam a entender o anúncio, mas não dizem quanto custou um cliente.</p>
  <h2>Três coisas para deixar prontas antes do primeiro anúncio</h2>
  <ol>
    <li><strong>A conversão configurada e testada.</strong> Sem ela, o lance automático não sabe o que buscar.</li>
    <li><strong>O custo que você aceita por conversa ou por cliente.</strong> É dele que sai a verba. A conta está em <a href="/blog/trafego-pago-negocio-local-perguntas-frequentes">tráfego pago para negócio local: 6 perguntas</a>.</li>
    <li><strong>O nome da campanha no padrão.</strong> O mesmo nome vira UTM, a etiqueta no link que conta ao Google Analytics de onde veio a visita. O modelo que uso está em <a href="/blog/midia-paga-na-pratica-processo-nomenclatura-utm">nomenclatura de campanhas e UTM</a>.</li>
  </ol>
  <h2>Quando dá para julgar o resultado</h2>
  <p>O Google orienta a avaliar a campanha depois de 2 ciclos de conversão ou de 2 semanas, o que for mais longo (<a href="https://support.google.com/google-ads/answer/13020501?hl=pt-BR">Ajuda do Google Ads</a>). Ciclo de conversão é o tempo entre o clique e a venda. Quem vende algo que o cliente pensa por um mês precisa de mais paciência do que quem vende almoço.</p>
  <p>O passo que mais faz falta vem depois do clique: anotar quantas conversas viraram venda. Uma coluna "virou venda?" na planilha de atendimentos já mostra quanto custou um cliente, e não só uma conversa.</p>
  <h2>Por qual artigo começar</h2>
  <p>Se você ainda está decidindo se anuncia, comece pelas <a href="/blog/trafego-pago-negocio-local-perguntas-frequentes">6 perguntas</a>. Se já vai abrir a conta, siga <a href="/blog/como-criar-campanha-google-ads-do-zero">como criar uma campanha no Google Ads do zero</a>, com o exemplo de uma oficina fictícia de Santa Rosa (RS). Se as campanhas já rodam e o relatório confunde, vá direto para a nomenclatura.</p>`,

  "site-rapido-e-encontravel": `
  <h2>O que este tema responde</h2>
  <p>O cliente clicou no anúncio ou achou você no Google. E agora: a página abre rápido, protege os dados dele e responde o que ele procurou? Os artigos daqui tratam dessas três partes, quase sempre com este blog como cobaia.</p>
  <h2>Rápido: três medidas do Google</h2>
  <p>O Google resume a experiência de carregamento em três números, as Core Web Vitals. Os limites de "bom" estão no <a href="https://web.dev/articles/vitals?hl=pt-br">web.dev</a>:</p>
  <ul>
    <li><strong>LCP</strong>, o tempo até o maior conteúdo aparecer: até 2,5 segundos.</li>
    <li><strong>INP</strong>, a demora para a página reagir a um toque: até 200 milissegundos.</li>
    <li><strong>CLS</strong>, o quanto a página pula enquanto carrega: até 0,1.</li>
  </ul>
  <p>Na página inicial deste blog, no celular, a nota do PageSpeed foi de 53 para 94 e o LCP caiu de 7,6 para 2,4 segundos (medições minhas no PageSpeed Insights, em 27 de outubro e 9 de novembro de 2026). O que mudei, o que funcionou e o que não funcionou está em <a href="/blog/blog-rapido-e-seguro-auditoria-e-roteiro-de-monitoramento">blog rápido e seguro</a>.</p>
  <h2>Seguro: a nota verde não mostra tudo</h2>
  <p>O mesmo blog tinha nota 100 em "práticas recomendadas" enquanto o servidor usava bibliotecas com duas vulnerabilidades críticas. Desempenho e segurança se conferem separados. Por isso o tema também passa por <a href="/blog/qa-antes-de-subir-codigo-por-que-nunca-edito-producao-direto">testar antes de publicar</a>.</p>
  <h2>Encontrável: no Google e no mapa</h2>
  <p>Aqui entram sitemap, título e descrição por página e uma resposta direta para a pergunta de quem busca. Para quem atende em um endereço, entra também o perfil no Google: veja <a href="/blog/como-aparecer-no-google-maps">como aparecer no Google Maps</a>.</p>
  <h2>Por qual artigo começar</h2>
  <p>Dono de negócio: leia o <a href="/blog/site-rapido-seguro-encontravel-guia-negocios-locais">guia para negócios locais</a> e depois <a href="/blog/como-deixar-o-site-mais-rapido-no-celular">como deixar o site mais rápido no celular</a>. Quem desenvolve pode ir direto para <a href="/blog/ssr-ssg-spa-qual-arquitetura-escolher">SSR, SSG ou SPA</a> e <a href="/blog/do-zero-ao-ar-dns-versionamento-deploy">do zero ao ar</a>.</p>`,

  "engenharia-no-marketing": `
  <h2>O que chamo de engenharia no marketing</h2>
  <p>É usar código, automação e IA para tirar o trabalho repetido do caminho e deixar a decisão com a pessoa. Comecei como desenvolvedor e virei gestor de tráfego sem parar de programar, então os dois lados aparecem juntos nos artigos deste tema.</p>
  <h2>Um exemplo: 189 vídeos em 6 dias</h2>
  <p>Um canal precisava voltar ao YouTube com 189 vídeos, cada um com título, descrição e miniatura originais. À mão, seria baixar, subir, colar e conferir 189 vezes. Um script em Python de cerca de 300 linhas fez os envios em 6 dias. Antes do lote grande, testei com 1 vídeo e depois com 5, todos privados. O passo a passo, com os limites que travaram o envio, está em <a href="/blog/upload-em-lote-youtube-python-api">upload em lote no YouTube</a>.</p>
  <h2>Como decido se vale automatizar</h2>
  <ol>
    <li><strong>A tarefa se repete?</strong> Se acontece uma vez só, quase sempre é mais rápido fazer à mão.</li>
    <li><strong>Dá para escrever a regra?</strong> Antes do código, defino o que conta como pronto. No caso dos vídeos: igual ao original, sem duplicata e na ordem certa.</li>
    <li><strong>O que acontece se der errado?</strong> Começo com um teste pequeno e guardo o progresso, para poder parar e continuar do mesmo ponto.</li>
    <li><strong>Quem confere?</strong> A IA escreve e executa rápido. O que publicar e quando parar continuam sendo decisão de gente.</li>
  </ol>
  <h2>E a inteligência artificial?</h2>
  <p>Os artigos sobre IA explicam as peças sem jargão, com o exemplo de uma ótica: <a href="/blog/llm-agente-skill-mcp-segundo-cerebro">LLM, agente, skill e MCP</a>, <a href="/blog/token-de-ia-o-que-e-consumo-como-economizar">o que é token e como gastar menos</a> e <a href="/blog/embedding-rag-transformer-banco-vetorial">embedding, RAG e banco vetorial</a>. Para o contraponto, leia <a href="/blog/fred-brooks-1975-e-o-retrocesso-que-a-ia-esta-causando-no-desenvolvimento">Fred Brooks, 1975</a>: acelerar sem saber para onde vai também aumenta o retrabalho.</p>
  <h2>Por qual artigo começar</h2>
  <p>Para ver um projeto inteiro, do problema ao resultado, comece pelo upload em lote. Para entender as palavras que aparecem em toda conversa sobre IA, comece por LLM, agente, skill e MCP.</p>`,

  "dashboards-e-bi": `
  <h2>Para que serve um dashboard de marketing</h2>
  <p>Para alguém tomar uma decisão sem precisar ligar para quem montou o painel. BI, sigla em inglês para inteligência de negócios, é o trabalho que vem antes: descobrir qual decisão é essa, de onde vêm os dados e quais deles são confiáveis.</p>
  <p>Pouca gente usa as ferramentas que tem. Numa pesquisa da BARC com a Eckerson Group, feita com 214 líderes de dados no fim de 2021, em média 25% dos funcionários usavam ativamente as ferramentas de BI da empresa. A referência completa e o que fazer a respeito estão em <a href="/blog/cliente-nao-compra-tecnologia-compra-o-problema-resolvido">cliente não compra tecnologia</a>.</p>
  <h2>Uma estrutura que funciona</h2>
  <ol>
    <li><strong>Topo, a resposta:</strong> de 3 a 5 números que dizem se está tudo bem, como conversões, custo por lead e receita.</li>
    <li><strong>Meio, a tendência:</strong> como esses números andaram e contra o que estão sendo comparados. Pode ser a meta, o período anterior ou o mesmo mês do ano passado.</li>
    <li><strong>Base, o detalhe:</strong> tabelas e filtros para quem precisa investigar.</li>
  </ol>
  <h2>O que conferir antes de entregar</h2>
  <ul>
    <li>O número do painel bate com o da plataforma de origem? Um dado divergente derruba a confiança em todos os outros.</li>
    <li>Cada pessoa vê só o que deveria? Esconder um botão não é controle de acesso: a regra precisa estar no servidor. Falha de controle de acesso é o primeiro item do <a href="https://owasp.org/Top10/2025/">OWASP Top 10 de 2025</a>, a lista de riscos críticos em aplicações web.</li>
    <li>Guarda dado de cliente? A LGPD exige medidas para proteger dados pessoais de acesso não autorizado (<a href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm">Lei nº 13.709/2018, art. 46</a>).</li>
  </ul>
  <h2>Por qual artigo começar</h2>
  <p>Se o seu painel existe e ninguém abre, comece por <a href="/blog/cliente-nao-compra-tecnologia-compra-o-problema-resolvido">cliente não compra tecnologia</a>. Se você montou ou vai montar um com IA, use o checklist de <a href="/blog/dashboards-com-ia-checklist-seguranca-ux">dashboards com IA: funcionar não é estar pronto</a>.</p>`,

  "seguranca-na-diretoria": `
  <h2>Por que segurança entra na pauta da diretoria</h2>
  <p>Porque boa parte das decisões que reduzem risco é de gestão: quem tem acesso ao quê, o que exige aprovação de duas pessoas e o que a empresa faz quando algo vaza. O time técnico executa, mas não decide sozinho.</p>
  <h2>O que a lei pede de quem guarda dados</h2>
  <p>Cadastro de cliente, lista de WhatsApp e ficha de funcionário são dados pessoais. A LGPD manda adotar medidas técnicas e administrativas para protegê-los (<a href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm">Lei nº 13.709/2018, art. 46</a>). Quando um incidente pode causar risco ou dano relevante às pessoas, a comunicação à ANPD e a elas deve sair em 3 dias úteis, salvo prazo de lei específica (<a href="https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis">ANPD</a>). É pouco tempo para descobrir, na hora, quem faz o quê.</p>
  <h2>O básico que cabe em qualquer empresa</h2>
  <ul>
    <li><strong>Senha única e segundo fator.</strong> Credencial roubada foi a porta de entrada em 22% das violações analisadas no relatório de 2025 da <a href="https://www.verizon.com/business/resources/articles/credential-stuffing-attacks-2025-dbir-research/">Verizon</a>.</li>
    <li><strong>Senha longa em vez de senha cheia de símbolos.</strong> O <a href="https://pages.nist.gov/800-63-4/sp800-63b.html">NIST</a>, instituto de padrões dos Estados Unidos, pede no mínimo 15 caracteres quando a senha é a única proteção, e 8 quando há segundo fator.</li>
    <li><strong>Menor acesso possível.</strong> Cada pessoa entra só no que o trabalho dela exige, e o acesso sai junto com quem sai da empresa.</li>
  </ul>
  <h2>Por onde começar</h2>
  <p>Leia o <a href="/blog/caso-binance-falsa-sensacao-de-seguranca">caso Binance</a>, que mostra como um ataque grande começou por um anúncio e uma entrevista de emprego falsa. Depois, se a empresa tem painel ou sistema próprio, passe pelo checklist de <a href="/blog/dashboards-com-ia-checklist-seguranca-ux">dashboards com IA</a>, que trata de login, níveis de acesso e dados expostos.</p>`,
};

const SEASONS = {
  "seguranca-e-pauta-de-diretoria": `
  <h2>O que você leva desta série</h2>
  <p>Cada episódio parte de um caso real, mostra a sequência do ataque e termina com o que dá para decidir na empresa. Você não precisa saber programar. Quando um termo técnico aparece, ele vem explicado.</p>
  <h2>O primeiro caso: cinco meses de preparo, 20 minutos de roubo</h2>
  <p>Em 29 de outubro de 2026, a Binance perdeu US$ 6,3 bilhões em criptomoedas, a maior parte em cerca de 20 minutos. Segundo o relatório preliminar da própria empresa, repercutido pela imprensa, a preparação começou em junho. Um engenheiro clicou num anúncio e instalou um programa adulterado. Em setembro, outro passou por uma entrevista de emprego falsa e baixou um "teste técnico" no notebook da empresa.</p>
  <p>O que interessa para quem dirige um negócio menor é o caminho: pessoas, pressa e permissão demais no computador de alguém. As fontes e a linha do tempo estão no <a href="/blog/caso-binance-falsa-sensacao-de-seguranca">episódio 1</a>.</p>
  <h2>Perguntas para a próxima reunião</h2>
  <ul>
    <li>Quem consegue, sozinho, aprovar um pagamento ou apagar o banco de dados?</li>
    <li>Quando alguém sai da empresa, quem desliga os acessos e em quanto tempo?</li>
    <li>Os sistemas principais exigem segundo fator de todo mundo, inclusive da diretoria?</li>
    <li>Se um cadastro de clientes vazar hoje, quem avisa os clientes e a ANPD?</li>
    <li>Quais parceiros e fornecedores têm acesso aos nossos dados?</li>
  </ul>
  <p>Se alguma ficou sem resposta, esse já é o primeiro item da pauta. Os outros artigos e as referências legais estão no tema <a href="/temas/seguranca-na-diretoria">Segurança é pauta de diretoria</a>.</p>`,
};

const pick = (map, slug) => (Object.hasOwn(map, slug) ? map[slug] : "");

export const temaIntro = (slug) => pick(TEMAS, slug);
export const seasonIntro = (slug) => pick(SEASONS, slug);
export const INTRO_SLUGS = { temas: Object.keys(TEMAS), seasons: Object.keys(SEASONS) };
