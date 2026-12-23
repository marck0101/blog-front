// Páginas que têm a caixa de inscrição (#assinar): home do blog, posts, temas e seasons.
// Nas outras (/sobre, /pre-diagnostico...), o "Assinar newsletter" do cabeçalho e do
// rodapé levava a um #assinar que não existe; ali o link vai para a caixa da home.
const COM_CAIXA = [/^\/blog\/?$/, /^\/blog\/[^/]+\/?$/, /^\/temas\/[^/]+\/?$/, /^\/seasons(\/[^/]+)?\/?$/];

export const temCaixaDeInscricao = (pathname = "") => COM_CAIXA.some((re) => re.test(pathname));

/** Destino do link "Assinar newsletter": a caixa da própria página ou a da home do blog */
export const linkAssinar = (pathname) => (temCaixaDeInscricao(pathname) ? "#assinar" : "/blog#assinar");
