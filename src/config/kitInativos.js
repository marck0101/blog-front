// Kit clientes inativos no meio do post (D4, 28/12/2026). O kit é pedido na página do catálogo,
// com e-mail obrigatório e newsletter opcional (D1). O blog só leva até lá: link entre sites
// próprios sem UTM (Padrão de UTM); o catálogo grava o domínio de origem (blog.marck0101.com.br).
export const KIT_INATIVOS = {
  id: "kit-clientes-inativos",
  url: "https://servicos.marck0101.com.br/produtos/planilha-inativos",
  titulo: "Kit clientes inativos",
  // Mesmo conteúdo que a página do catálogo descreve; sem prometer resultado
  texto:
    "Uma planilha para listar quem já comprou e sumiu, separar por 3, 6 e 12 meses sem comprar, usar uma mensagem pronta por grupo e acompanhar quem respondeu.",
  detalhe: "Grátis. Você baixa na hora, depois de informar o e-mail.",
  botao: "Ver o kit e baixar",
};

// Posts para dono de negócio (o público do kit). Tecnologia, carreira, design e growth
// continuam com a caixa da newsletter.
export const KIT_CATEGORIAS = ["marketing", "negocios", "trafego"];

export const kitNoPost = (categoria) => KIT_CATEGORIAS.includes(categoria);
