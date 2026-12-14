// Fonte única dos textos do admin: o menu (rótulo + descrição), a ajuda "?" de
// cada página (para que serve / quando usar) e a página "Comece aqui" leem daqui.
// match: "exact" = só o caminho | "prefix" = caminho e subrotas

export const ADMIN_PAGES = {
  posts: {
    to: "/admin/posts",
    match: "prefix",
    label: "Posts",
    description: "Escrever, editar e publicar posts",
    purpose: "Lista todos os posts, com rascunhos, agendados e publicados, e leva ao editor.",
    when: "Para escrever, revisar, agendar ou achar um post.",
  },
  calendar: {
    to: "/admin/calendar",
    match: "exact",
    label: "Calendário",
    description: "Datas dos posts; arraste para remarcar",
    purpose: "Mostra os posts por data de publicação e deixa remarcar arrastando.",
    when: "Para agendar a semana e garantir pelo menos um post por semana.",
  },
  seasons: {
    to: "/admin/seasons",
    match: "exact",
    label: "Séries (Seasons)",
    description: "Posts que se completam, com FAQ",
    purpose: "Reúne posts que se completam em uma série, com a ordem dos episódios e um FAQ.",
    when: "Ao criar uma série nova ou reordenar os episódios.",
  },
  map: {
    to: "/admin/mapa",
    match: "exact",
    label: "Mapa de links",
    description: "Como os posts se ligam; órfãos e links quebrados",
    purpose: "Mostra como os posts se ligam entre si e aponta posts órfãos e links quebrados.",
    when: "Depois de publicar, para reforçar a ligação entre posts.",
  },
  showcase: {
    to: "/admin/showcase",
    match: "exact",
    label: "Destaques da home",
    description: "O que aparece no topo da home",
    purpose: "Define os posts fixados e os destaques da semana no topo da home do blog.",
    when: "Quando um post novo ou antigo merece ficar à vista.",
  },
  trash: {
    to: "/admin/trash",
    match: "exact",
    label: "Lixeira",
    description: "Restaurar o que foi excluído",
    purpose: "Guarda o que foi excluído para você restaurar ou apagar de vez.",
    when: "Se excluiu algo sem querer ou para limpar de vez.",
  },
  subscribers: {
    to: "/admin/subscribers",
    match: "exact",
    label: "Assinantes",
    description: "Quem recebe os e-mails",
    purpose: "Lista quem assinou, com status e origem, e permite cadastrar e exportar.",
    when: "Para conferir a base, cadastrar alguém ou tratar um cancelamento.",
  },
  audiences: {
    to: "/admin/audiences",
    match: "exact",
    label: "Listas de envio",
    description: "Grupos para mirar um envio",
    purpose: "Cria grupos de pessoas, importados ou formados por assinantes, para mirar um envio.",
    when: "Antes de um envio que não deve ir para todo mundo.",
  },
  campaigns: {
    to: "/admin/campaigns",
    match: "prefix",
    label: "E-mails",
    description: "Newsletter, exclusivos e aviso de post novo",
    purpose: "Cria e acompanha newsletters, conteúdos exclusivos e avisos de post novo.",
    when: "Para enviar um e-mail ou ver como foi o último.",
  },
  comments: {
    to: "/admin/comments",
    match: "exact",
    label: "Comentários",
    description: "Aprovar o que os leitores escrevem",
    purpose: "Fila de comentários dos leitores para aprovar, responder ou recusar.",
    when: "Quando aparecer o contador vermelho no menu.",
    badge: "pendingComments",
  },
  suggestions: {
    to: "/admin/sugestoes",
    match: "exact",
    label: "Sugestões",
    description: "O que chega pela caixinha",
    purpose: "Reúne as ideias que os leitores mandam pela caixinha de sugestões.",
    when: "Para escolher o próximo tema e avisar quem sugeriu.",
    badge: "newSuggestions",
  },
  polls: {
    to: "/admin/enquetes",
    match: "exact",
    label: "Enquetes",
    description: "Perguntas de 1 clique dentro dos posts",
    purpose: "Cria perguntas de 1 clique para colocar no meio do post e mostra quantas pessoas escolheram cada opção. O voto é anônimo: só a contagem fica guardada.",
    when: "Ao criar uma enquete, copiar o código para o post ou ver o resultado.",
  },
  searchConsole: {
    to: "/admin/search-console",
    match: "exact",
    label: "Search Console",
    description: "Indexação dos posts, conferida sozinha",
    purpose: "Mostra se cada post publicado está indexado no Google (conferido sozinho todo dia pela inspeção de URL), a data da última checagem e os posts não indexados há mais de 7 dias, com sugestões de link interno.",
    when: "Depois de publicar, para acompanhar a indexação; use \"Conferir agora\" para rodar o próximo lote na hora.",
  },
  cockpit: {
    to: "/admin/cockpit",
    match: "prefix",
    label: "Hoje (Cockpit)",
    description: "O que importa agora, com a fonte de cada número",
    purpose: "Resume o que importa agora e diz de onde veio cada número.",
    when: "No começo do dia, antes de qualquer decisão.",
  },
  dashboard: {
    to: "/admin",
    match: "exact",
    label: "Visão do blog",
    description: "Mais lidos, buscas e envios pendentes",
    purpose: "Mostra os posts mais lidos, as buscas dos leitores e os envios pendentes.",
    when: "Para ver como o blog está indo e o que ficou pendente.",
  },
  metrics: {
    to: "/admin/metrics",
    match: "exact",
    label: "Métricas",
    description: "Assinantes, e-mails e engajamento",
    purpose: "Mostra a evolução de assinantes, e-mails enviados e o engajamento nos posts.",
    when: "Para comparar períodos e ver o que funcionou.",
  },
  features: {
    to: "/admin/recursos",
    match: "exact",
    label: "Liga/desliga do blog",
    description: "Ligar ou desligar recursos do blog",
    purpose: "Liga ou desliga recursos que o leitor vê, como índice do post e barra de leitura.",
    when: "Para testar um recurso ou desligar um que deu problema.",
  },
  security: {
    to: "/admin/security",
    match: "exact",
    label: "Segurança",
    description: "2FA e login com Google",
    purpose: "Configura as duas etapas do painel: Google (ou senha) e app autenticador.",
    when: "Ao trocar de celular, refazer o 2FA ou revisar o acesso.",
  },
  audit: {
    to: "/admin/auditoria",
    match: "exact",
    label: "Auditoria",
    description: "Quem fez o quê no painel",
    purpose: "Registro de quem fez o quê no painel e quando, sem guardar o conteúdo.",
    when: "Para investigar uma mudança inesperada.",
  },
};

export const ADMIN_GROUPS_CONFIG = [
  { label: "Conteúdo", keys: ["posts", "calendar", "seasons", "map", "showcase", "trash"] },
  { label: "Audiência", keys: ["subscribers", "audiences", "campaigns", "comments", "suggestions", "polls"] },
  { label: "Resultados", keys: ["cockpit", "dashboard", "metrics", "searchConsole"] },
  { label: "Operação", keys: ["features", "security", "audit"] },
];

// Menu clássico (modo tutorial DESLIGADO, o padrão): como era antes do P-27 A.
// Mesmas rotas; só rótulos e agrupamento antigos, sem descrições. "key" liga ao ícone.
export const ADMIN_MENU_CLASSICO = [
  {
    label: "Conteúdo",
    links: [
      { key: "cockpit", to: "/admin/cockpit", label: "Cockpit", match: "prefix" },
      { key: "dashboard", to: "/admin", label: "Dashboard", match: "exact" },
      { key: "posts", to: "/admin/posts", label: "Posts", match: "prefix" },
      { key: "calendar", to: "/admin/calendar", label: "Calendário", match: "exact" },
      { key: "seasons", to: "/admin/seasons", label: "Seasons", match: "exact" },
      { key: "map", to: "/admin/mapa", label: "Mapa", match: "exact" },
      { key: "showcase", to: "/admin/showcase", label: "Vitrine", match: "exact" },
      { key: "features", to: "/admin/recursos", label: "Recursos", match: "exact" },
      { key: "trash", to: "/admin/trash", label: "Lixeira", match: "exact" },
    ],
  },
  {
    label: "Audiência",
    links: [
      { key: "subscribers", to: "/admin/subscribers", label: "Assinantes", match: "exact" },
      { key: "audiences", to: "/admin/audiences", label: "Públicos", match: "exact" },
      { key: "campaigns", to: "/admin/campaigns", label: "Envios", match: "prefix" },
      { key: "comments", to: "/admin/comments", label: "Comentários", match: "exact", badge: "pendingComments" },
      { key: "suggestions", to: "/admin/sugestoes", label: "Sugestões", match: "exact", badge: "newSuggestions" },
      { key: "polls", to: "/admin/enquetes", label: "Enquetes", match: "exact" },
      { key: "metrics", to: "/admin/metrics", label: "Métricas", match: "exact" },
      { key: "searchConsole", to: "/admin/search-console", label: "Search Console", match: "exact" },
    ],
  },
  {
    label: "Conta",
    links: [
      { key: "security", to: "/admin/security", label: "Segurança", match: "exact" },
      { key: "audit", to: "/admin/auditoria", label: "Auditoria", match: "exact" },
    ],
  },
];

export const START_HERE = {
  to: "/admin/comece-aqui",
  match: "exact",
  label: "Comece aqui",
  description: "O mapa do painel e o caminho de um post",
  purpose: "Mostra o mapa do painel e o caminho de um post, do rascunho ao resultado.",
  when: "Na primeira vez no painel ou sempre que se perder.",
};

export const POST_PATH_STEPS = [
  { title: "Rascunho", text: "Escreva o post em Posts e salve como rascunho." },
  { title: "Revisar", text: "Releia e confira que não sobrou nenhum \"A COMPLETAR\" no texto." },
  { title: "Agendar", text: "Marque a data no Calendário, de preferência uma segunda-feira." },
  { title: "Publicação", text: "A rotina das 9h publica o post na data marcada." },
  { title: "Aviso", text: "O aviso sai por e-mail e LinkedIn, conforme o que você deixou ligado no post." },
  { title: "Acompanhar", text: "Veja a resposta em Hoje (Cockpit) e em Visão do blog." },
];
