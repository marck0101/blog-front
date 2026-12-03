import { useState } from "react";

const W = 320;
const H = 120;
const PAD_X = 6;
const PAD_TOP = 10;
const PAD_BOTTOM = 4;

/** Topo "redondo" da escala: 1, 2, 2,5 ou 5 × 10^k, no mínimo 1 */
export function niceMax(v) {
  if (!Number.isFinite(v) || v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((s) => v <= s * exp);
  return step * exp;
}

/**
 * Linha de uma série semanal (Placar do Cockpit). Uma série só: sem legenda, o
 * título do cartão dá o nome.
 * - points: [{ label, value (null = sem dado), current, statusText }]
 * - meta: linha de referência fina com rótulo (null = sem meta)
 * - Semana atual (ainda em andamento) com ponto vazado
 * - Hover, toque ou setas do teclado: linha vertical na semana + valor, situação e datas
 */
export default function WeekLineChart({ points, meta = null, label, formatValue }) {
  const [hover, setHover] = useState(null);
  const n = points.length;
  const values = points.map((p) => p.value).filter((v) => Number.isFinite(v));
  // Folga de 20% acima da meta: a linha da meta não cola na linha do topo
  const top = niceMax(Math.max(...values, Number.isFinite(meta) ? meta * 1.2 : 0, 0));
  const x = (i) => (n === 1 ? W / 2 : PAD_X + (i * (W - PAD_X * 2)) / (n - 1));
  const y = (v) => H - PAD_BOTTOM - (v / top) * (H - PAD_TOP - PAD_BOTTOM);
  const pct = (px, total) => `${(px / total) * 100}%`;

  // Um caminho por trecho contínuo (semana sem dado quebra a linha)
  const segments = [];
  let run = [];
  points.forEach((p, i) => {
    if (!Number.isFinite(p.value)) {
      if (run.length) segments.push(run);
      run = [];
    } else run.push(i);
  });
  if (run.length) segments.push(run);
  const path = (idx) => idx.map((i, k) => `${k ? "L" : "M"}${x(i).toFixed(1)},${y(points[i].value).toFixed(1)}`).join(" ");

  const pick = (clientX, rect) => {
    const i = Math.round(((clientX - rect.left) / rect.width) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const d = e.key === "ArrowLeft" ? -1 : 1;
      setHover((h) => Math.min(n - 1, Math.max(0, (h ?? (d > 0 ? -1 : n)) + d)));
    } else if (e.key === "Escape") setHover(null);
  };

  const last = points[n - 1];
  const summary =
    `${label}: ${values.length ? `de ${formatValue(Math.min(...values))} a ${formatValue(Math.max(...values))}` : "sem dados"} ` +
    `nas últimas ${n} semanas${Number.isFinite(meta) ? `; meta semanal ${formatValue(meta)}` : ""}` +
    `${last && Number.isFinite(last.value) ? `; semana atual ${formatValue(last.value)}` : ""}. Use as setas para ver cada semana.`;

  const h = hover !== null ? points[hover] : null;
  const dots = points.map((p, i) => ({ p, i })).filter(({ p }) => Number.isFinite(p.value));

  return (
    <div className="relative">
      <div className="flex gap-2">
        {/* Eixo Y: só o zero e o topo, em tinta secundária */}
        <div className="flex flex-col justify-between text-[11px] text-gray-500 dark:text-gray-400 tabular-nums text-right w-16 shrink-0 py-0.5" aria-hidden="true">
          <span>{formatValue(top)}</span>
          <span>{formatValue(0)}</span>
        </div>
        <div className="relative flex-1 min-w-0">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="block w-full h-28 touch-none rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            role="img"
            aria-label={summary}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onBlur={() => setHover(null)}
            onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
            onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
            onPointerLeave={() => setHover(null)}
          >
            {/* Grade recessiva: base (zero) e topo, 1px sólido */}
            {[0, top].map((v) => (
              <line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} className="stroke-gray-200 dark:stroke-gray-700" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            {Number.isFinite(meta) && meta > 0 && (
              <line data-meta x1={0} x2={W} y1={y(meta)} y2={y(meta)} className="stroke-gray-500 dark:stroke-gray-400" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            )}
            <g className="text-blue-600 dark:text-blue-400">
              {segments.map((idx) =>
                idx.length > 1 ? (
                  <path key={idx[0]} d={path(idx)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                ) : null
              )}
            </g>
            {hover !== null && (
              <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} className="stroke-gray-400 dark:stroke-gray-500" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            )}
          </svg>

          {/* Pontos em HTML: no SVG esticado (preserveAspectRatio=none) o círculo viraria elipse */}
          {dots.map(({ p, i }) => {
            const show = p.current || hover === i || segments.some((s) => s.length === 1 && s[0] === i);
            if (!show) return null;
            return (
              <span
                key={i}
                data-current={p.current ? "true" : undefined}
                aria-hidden="true"
                className={`pointer-events-none absolute w-2 h-2 -ml-1 -mt-1 rounded-full ring-2 ring-white dark:ring-gray-900 ${
                  p.current && hover !== i ? "bg-white dark:bg-gray-900 border-2 border-blue-600 dark:border-blue-400" : "bg-blue-600 dark:bg-blue-400"
                }`}
                style={{ left: pct(x(i), W), top: pct(y(p.value), H) }}
              />
            );
          })}

          {Number.isFinite(meta) && meta > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 -translate-y-full pb-0.5 text-[11px] text-gray-500 dark:text-gray-400 bg-white/80 dark:bg-gray-900/80 px-1 rounded"
              style={{ top: pct(y(meta), H) }}
            >
              meta {formatValue(meta)}
            </span>
          )}

          {!values.length && (
            <p className="absolute inset-x-0 bottom-2 text-center text-sm text-gray-500 dark:text-gray-400 pointer-events-none">
              Sem dados nestas {n} semanas
            </p>
          )}

          {/* Dica presa ao lado de dentro do cartão: na metade direita, alinha pela direita */}
          {h && (
            <div
              role="status"
              className="pointer-events-none absolute z-20 bottom-full mb-1 whitespace-nowrap rounded-md border bg-white dark:bg-gray-800 dark:border-gray-700 px-2 py-1 text-xs shadow-md"
              style={hover < n / 2 ? { left: pct(x(hover), W) } : { right: `calc(100% - ${pct(x(hover), W)})` }}
            >
              <span className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">{Number.isFinite(h.value) ? formatValue(h.value) : "sem dado"}</span>{" "}
              <span className="text-gray-500 dark:text-gray-300">
                {h.label}
                {h.current ? " (atual)" : ""}
                {h.statusText ? ` · ${h.statusText}` : ""}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="flex justify-between pl-18 mt-1 text-[11px] text-gray-500 dark:text-gray-400 tabular-nums" aria-hidden="true">
        <span>{points[0]?.label.split(" a ")[0]}</span>
        <span>{last?.label.split(" a ")[0]}</span>
      </div>
    </div>
  );
}
