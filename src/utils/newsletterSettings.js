// Configuração da newsletter no painel (backend: /api/newsletter/settings)
export const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const FIELDS = ["mode", "digestSubject", "digestWeekday", "digestLinks"];

// Só o que mudou (o PATCH recusa corpo vazio)
export function changedFields(saved, form) {
  const out = {};
  for (const k of FIELDS) {
    const value = k === "digestSubject" ? form[k].trim() : form[k];
    if (value !== saved[k]) out[k] = value;
  }
  return out;
}
