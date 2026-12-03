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
