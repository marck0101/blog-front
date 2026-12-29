// Páginas que têm a caixa de inscrição (#assinar): home do blog, posts, temas e seasons.
// Nas outras (/sobre, /pre-diagnostico...), o "Assinar newsletter" do cabeçalho e do
// rodapé levava a um #assinar que não existe; ali o link vai para a caixa da home.
const COM_CAIXA = [/^\/blog\/?$/, /^\/blog\/[^/]+\/?$/, /^\/temas\/[^/]+\/?$/, /^\/seasons(\/[^/]+)?\/?$/];
const POST = /^\/blog\/[^/]+\/?$/;

export const temCaixaDeInscricao = (pathname = "") => COM_CAIXA.some((re) => re.test(pathname));

/**
 * Destino do link "Assinar newsletter": a caixa da própria página ou a da home do blog.
 * cabecalho: no post, o link do cabeçalho leva à caixa do topo (#assinar-post-topo, logo depois
 * da resposta direta; antes rolava até a do fim, a ~13.500 px no celular). Quem já assina não
 * tem a caixa do topo, então segue para #assinar (a linha "você já recebe"). O rodapé fica no fim.
 */
export const linkAssinar = (pathname, { cabecalho = false, assinante = false } = {}) => {
  if (!temCaixaDeInscricao(pathname)) return "/blog#assinar";
  if (cabecalho && !assinante && POST.test(pathname)) return "#assinar-post-topo";
  return "#assinar";
};
