// Textos e contas da página Hoje do Cockpit (sem dependência de tela)

const MIN = 60 * 1000;

/** "agora", "há 5 min", "há 3 h", "há 2 d"; sem data: "nunca" */
export function timeAgo(date, now = Date.now()) {
  if (!date) return "nunca";
  const diff = now - new Date(date).getTime();
  if (diff < MIN) return "agora";
  if (diff < 60 * MIN) return `há ${Math.floor(diff / MIN)} min`;
  if (diff < 24 * 60 * MIN) return `há ${Math.floor(diff / (60 * MIN))} h`;
  return `há ${Math.floor(diff / (24 * 60 * MIN))} d`;
}

/** Retrato velho: passou de staleAfterSec (2× o esperado). Sem data com prazo: velho. */
export function isStale(tile, now = Date.now()) {
  if (!tile?.staleAfterSec) return false;
  if (!tile.updatedAt) return true;
  return now - new Date(tile.updatedAt).getTime() > tile.staleAfterSec * 1000;
}

const SOURCES = {
  prospect0101: "prospect0101",
  benchmark0101: "benchmark0101",
  blog: "blog",
  ga4: "GA4",
  gsc: "Search Console",
  reports: "relatórios",
  cockpit: "cockpit",
};

/** "prospect0101 · atualizado há 5 min" (sem retrato: "sem atualização") */
export function sourceLine(tile, now = Date.now()) {
  const name = SOURCES[tile?.source] || tile?.source || "—";
  return tile?.updatedAt ? `${name} · atualizado ${timeAgo(tile.updatedAt, now)}` : `${name} · sem atualização`;
}

export const brl = (n) =>
  typeof n === "number" ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }) : "—";

export const num = (n) => (typeof n === "number" ? n.toLocaleString("pt-BR") : "—");

// Status da receita: texto + símbolo (nunca só cor)
export const PACING_STATUS = {
  no_caminho: { label: "No caminho", symbol: "✓" },
  atencao: { label: "Atenção", symbol: "▲" },
  fora: { label: "Fora do ritmo", symbol: "✕" },
  sem_dados: { label: "Sem dados", symbol: "–" },
};

export const JOB_STATUS = {
  ok: { label: "OK", symbol: "✓" },
  rodando: { label: "Rodando", symbol: "…" },
  atrasada: { label: "Atrasada", symbol: "▲" },
  falhou: { label: "Falhou", symbol: "✕" },
};

// ===== Automações e Placar (marca: tinta, nota e tijolo; sem semáforo) =====

// Destaque por tinta (normal), nota (apagado) e tijolo (precisa de atenção)
export const INK = "text-gray-900 dark:text-gray-100";
export const NOTE = "text-gray-500 dark:text-gray-400";
export const BRICK = "text-[#9a3b26] dark:text-[#e59a85]";

export const AUTOMACAO_STATUS = {
  ok: { label: "OK", symbol: "✓", tone: INK },
  rodando: { label: "Rodando", symbol: "…", tone: NOTE },
  atrasada: { label: "Atrasada", symbol: "▲", tone: BRICK },
  falhou: { label: "Falhou", symbol: "✕", tone: BRICK },
  nunca_rodou: { label: "Nunca rodou", symbol: "–", tone: NOTE },
  nao_conectada: { label: "Não conectada", symbol: "–", tone: NOTE },
};

export const NAO_CONECTADA_HINT = "Ainda não mandou nenhum sinal. Ligar esta rotina é o item C1.";

/**
 * Rótulo único de uma rotina (Hoje e Automações). Rotina que nunca mandou sinal é
 * "Não conectada" (neutra, não é atraso); atrasada é quem já deu sinal e parou.
 */
export function jobLabel(job) {
  if (job?.neverRan || job?.status === "nunca_rodou") {
    return { key: "nao_conectada", ...AUTOMACAO_STATUS.nao_conectada, hint: NAO_CONECTADA_HINT };
  }
  const key = AUTOMACAO_STATUS[job?.status] ? job.status : "ok";
  return { key, ...AUTOMACAO_STATUS[key], hint: null };
}

/** 900 -> "15 min"; 3600 -> "1 h"; 86400 -> "24 h" */
export function everyLabel(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  if (sec < 3600) return `${Math.round(sec / 60)} min`;
  return `${Math.round((sec / 3600) * 10) / 10} h`.replace(".", ",");
}

/** Contagem do tile: "Não conectada" não é problema */
export function jobsSummary(jobs = []) {
  const labels = jobs.map((j) => jobLabel(j).key);
  const total = jobs.length;
  const conectadas = labels.filter((k) => k !== "nao_conectada").length;
  const problema = labels.filter((k) => k === "atrasada" || k === "falhou").length;
  return { total, conectadas, problema, text: `${conectadas} de ${total} conectadas · ${problema} com problema` };
}

export const historyLink = (job) => `/admin/cockpit/automacoes?job=${encodeURIComponent(job)}`;

export const PLACAR_STATUS = {
  abaixo: { label: "Abaixo da meta", symbol: "▼", tone: BRICK },
  na_meta: { label: "Na meta", symbol: "=", tone: INK },
  acima: { label: "Acima da meta", symbol: "▲", tone: INK },
  sem_meta: { label: "Sem meta", symbol: "–", tone: NOTE },
  sem_dados: { label: "Sem dado", symbol: "–", tone: NOTE },
};

/** 1500 -> "1,5 s"; 90000 -> "1 min 30 s"; sem valor: "—" */
export function duration(ms) {
  if (!Number.isFinite(ms)) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`;
  const m = Math.floor(s / 60);
  const rest = Math.round(s % 60);
  return rest ? `${m} min ${rest} s` : `${m} min`;
}

/** "2026-W48" + início "2026-11-23" -> "23/11" */
export const dayMonth = (key) => (key ? `${key.slice(8, 10)}/${key.slice(5, 7)}` : "");

/** Valor do placar: reais para receita, número para o resto */
export const placarValue = (value, unit) => (unit === "brl" ? brl(value) : num(value));

// ===== Configurar (meta mensal e agenda das rotinas) =====

// Unidades do formulário de agenda, da maior para a menor
export const TIME_UNITS = [
  { key: "d", label: "dias", sec: 86400 },
  { key: "h", label: "horas", sec: 3600 },
  { key: "min", label: "minutos", sec: 60 },
];

// Limites da API (cockpit.schemas.js): esperado de 1 min a 31 dias; folga de 0 a 31 dias
export const EXPECTED_MIN_SEC = 60;
export const EVERY_MAX_SEC = 31 * 86400;
export const META_MAX = 100000000;

/** 86400 -> { value: "1", unit: "d" }; 5400 -> { value: "90", unit: "min" }; 0 -> { value: "0", unit: "min" } */
export function secToParts(sec) {
  const s = Number.isFinite(sec) && sec > 0 ? Math.round(sec) : 0;
  if (s === 0) return { value: "0", unit: "min" };
  const unit = TIME_UNITS.find((u) => s % u.sec === 0) || TIME_UNITS[TIME_UNITS.length - 1];
  return { value: String(Math.round(s / unit.sec)), unit: unit.key };
}

/** { value: "1,5", unit: "h" } -> 5400; texto vazio ou inválido -> NaN */
export function partsToSec({ value, unit }) {
  const text = String(value ?? "").trim().replace(",", ".");
  const u = TIME_UNITS.find((x) => x.key === unit);
  if (!text || !u || !/^\d+(\.\d+)?$/.test(text)) return NaN;
  return Math.round(Number(text) * u.sec);
}

/** "15.000", "15000,50", "R$ 20.000" -> número; vazio ou inválido -> NaN */
export function parseBrl(text) {
  const t = String(text ?? "").replace(/R\$\s?/i, "").trim().replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  return Number(t);
}

/**
 * Agenda digitada -> { body, errors }. body só leva o que mudou em relação à rotina
 * (vazio = nada a salvar); errors por campo, em texto para o usuário.
 */
export function jobChanges(job, form) {
  const errors = {};
  const label = String(form.label ?? "").trim();
  if (!label) errors.label = "Dê um nome à rotina.";
  else if (label.length > 80) errors.label = "Use até 80 caracteres.";

  const every = partsToSec(form.every);
  if (!Number.isFinite(every)) errors.every = "Use só números.";
  else if (every < EXPECTED_MIN_SEC || every > EVERY_MAX_SEC) errors.every = "Entre 1 minuto e 31 dias.";

  const grace = partsToSec(form.grace);
  if (!Number.isFinite(grace)) errors.grace = "Use só números.";
  else if (grace > EVERY_MAX_SEC) errors.grace = "Até 31 dias.";

  const body = {};
  if (!Object.keys(errors).length) {
    if (label !== job.label) body.label = label;
    if (every !== job.expectedEverySec) body.expectedEverySec = every;
    if (grace !== (job.graceSec || 0)) body.graceSec = grace;
  }
  return { body, errors };
}

/** Linhas "antes → depois" da confirmação de agenda */
export function jobChangeLines(job, body) {
  const lines = [];
  if ("label" in body) lines.push({ field: "Nome", before: job.label, after: body.label });
  if ("expectedEverySec" in body) lines.push({ field: "Esperado a cada", before: everyLabel(job.expectedEverySec), after: everyLabel(body.expectedEverySec) });
  if ("graceSec" in body) lines.push({ field: "Folga", before: graceLabel(job.graceSec || 0), after: graceLabel(body.graceSec) });
  return lines;
}

/** Folga: 0 vira "sem folga" (everyLabel daria "—") */
export const graceLabel = (sec) => (sec > 0 ? everyLabel(sec) : "sem folga");
