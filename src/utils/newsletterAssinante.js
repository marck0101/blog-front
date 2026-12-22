// Marca, só neste navegador, que a pessoa já assina a newsletter, para não mostrar de novo
// as caixas de inscrição. Guarda só a data, nunca o e-mail (sem dado pessoal no navegador).
// Sem localStorage (navegação privada restrita): tudo segue como antes, com as caixas.
export const CHAVE_ASSINANTE = "mk_newsletter_assinante";

export function jaAssina() {
  try {
    return Boolean(localStorage.getItem(CHAVE_ASSINANTE));
  } catch {
    return false;
  }
}

export function marcarAssinante() {
  try {
    localStorage.setItem(CHAVE_ASSINANTE, new Date().toISOString().slice(0, 10));
  } catch {
    /* sem localStorage */
  }
}

export function desmarcarAssinante() {
  try {
    localStorage.removeItem(CHAVE_ASSINANTE);
  } catch {
    /* sem localStorage */
  }
}
