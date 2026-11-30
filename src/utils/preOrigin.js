// Origem do pedido de pré-diagnóstico (R4): de qual página do blog a pessoa veio.
// Só caminho de página (slug), nunca query string, e-mail, nome ou qualquer dado de pessoa.
const SLUG_MAX = 60;

/** "/blog/meu-post?utm=x#a" -> "/blog/meu-post"; "/blog" -> "/blog"; qualquer outra coisa -> "" */
export function originPath(raw) {
  const path = String(raw ?? "").split(/[?#]/)[0].toLowerCase().replace(/\/+$/, "");
  if (path === "/blog") return "/blog";
  const m = path.match(/^\/blog\/([a-z0-9-]+)$/);
  return m && m[1].length <= SLUG_MAX ? path : "";
}

/** Caminho de origem -> texto curto da mensagem: "/blog/meu-post" -> "blog-meu-post"; home do blog -> "blog-home" */
export function originRef(raw) {
  const path = originPath(raw);
  if (!path) return "";
  return path === "/blog" ? "blog-home" : `blog-${path.slice("/blog/".length)}`;
}

/**
 * Última linha da mensagem, discreta e sem código técnico (P-20261129-32): diz ao Marcos
 * de onde a pessoa veio. "/blog" -> "(vim pelo blog)";
 * "/blog/como-aparecer-no-google" -> "(vim pelo blog: como aparecer no google)"; inválido -> "".
 * Não aparece na tela: só no texto que abre no WhatsApp ou no e-mail.
 */
export function originNote(raw) {
  const path = originPath(raw);
  if (!path) return "";
  if (path === "/blog") return "(vim pelo blog)";
  return `(vim pelo blog: ${path.slice("/blog/".length).replace(/-+/g, " ").trim()})`;
}

/** Link para o pré-diagnóstico levando a origem (só quando for uma página válida do blog) */
export function preDiagnosticoLink(fromPath) {
  const path = originPath(fromPath);
  return path ? `/pre-diagnostico?de=${path}` : "/pre-diagnostico";
}
