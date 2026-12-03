// Formatação do painel "Desempenho"

// Tempo médio de engajamento por visitante: "2min 05s"
export function formatDuration(seconds) {
  const s = Math.round(seconds || 0);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, "0")}s`;
}

// Variação ao período anterior. Sem base (0) não existe porcentagem: o texto diz isso.
export function variation(current, previous) {
  if (!previous) return current ? { text: "novo no período", tone: "up", arrow: "▲" } : { text: "sem dados no período anterior", tone: "flat", arrow: "" };
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 0.05) return { text: "igual ao período anterior", tone: "flat", arrow: "=" };
  const text = `${pct > 0 ? "+" : "-"}${Math.abs(pct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% vs. período anterior`;
  return { text, tone: pct > 0 ? "up" : "down", arrow: pct > 0 ? "▲" : "▼" };
}

// Tempo de Web Vital em ms: "2,9 s" a partir de 1 segundo, "350 ms" abaixo disso
export function formatMs(ms) {
  if (ms === null || ms === undefined) return "—";
  if (ms >= 1000) return `${(ms / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  return `${Math.round(ms).toLocaleString("pt-BR")} ms`;
}

// CLS (sem unidade): "0,05", "0,125"
export function formatCls(value) {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
}

// Texto do resultado do "Atualizar agora"
export function refreshMessage(result, err) {
  if (err) {
    const status = err.response?.status;
    if (status === 409) return { tone: "info", text: "O Google ainda não está configurado no backend, então não há o que atualizar." };
    if (status === 429) {
      const min = Math.max(1, Math.ceil(Number(err.response.headers?.["retry-after"] || 60) / 60));
      return { tone: "error", text: `Limite de 3 atualizações por hora atingido. Tente de novo em ${min} min.` };
    }
    return { tone: "error", text: "Não foi possível atualizar agora. A coleta automática segue rodando uma vez por dia." };
  }
  if (result.status === "parcial") {
    return { tone: "error", text: `Atualizado em parte. Falhou: ${result.errors.join("; ")}` };
  }
  return { tone: "ok", text: "Dados do Google atualizados." };
}
