// Regras do formulário curto do pré-diagnóstico (src/components/PreDiagnosticoForm.jsx).
// A API confere de novo (blog-backend, app/validation/leads.schemas.js).

export const MESSAGE_MAX = 1000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Parece e-mail ou telefone com DDD (a API confere de novo, com as regras do Brasil) */
export function contatoValido(value) {
  const v = String(value ?? "").trim();
  if (v.includes("@")) return EMAIL_RE.test(v);
  if (!/^[\d\s()+.-]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "").replace(/^0/, "");
  return digits.length >= 10 && digits.length <= 13;
}

/** ?ref= do link (a LP manda ref=lp): só letras, números, - e _ */
export function safeRef(value) {
  const v = String(value ?? "").trim().toLowerCase();
  return /^[a-z0-9_-]{1,40}$/.test(v) ? v : "";
}
