// Por onde o assinante saiu (backend: Subscriber.unsubscribeReason; null vira "sem-registro")
export const UNSUB_REASON_LABELS = {
  email: "Link do e-mail",
  painel: "Pelo painel",
  limpeza: "Limpeza da base",
  "sem-registro": "Sem registro",
};
export const UNSUB_REASONS = Object.keys(UNSUB_REASON_LABELS);

// "2026-12" → "dez/26"
export function monthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  const name = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("pt-BR", { month: "short", timeZone: "UTC" }).replace(".", "");
  return `${name}/${String(y).slice(2)}`;
}

export const signed = (n) => (n > 0 ? `+${n}` : String(n));
