import { useEffect, useState } from "react";
import MetricsService from "../../services/metrics.service";
import { UNSUB_REASONS, UNSUB_REASON_LABELS, monthLabel, signed } from "../../utils/subscriberReasons";

// Saldo líquido mensal da newsletter (últimos 12 meses): entradas − saídas.
// Barra para cima = cresceu; para baixo = encolheu. Tabela com o motivo das saídas.
export default function MonthlyBalance() {
  const [months, setMonths] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    MetricsService.monthly(12)
      .then((d) => active && (setMonths(d.months), setFailed(false)))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [attempt]);

  if (failed) {
    return (
      <p className="text-sm text-red-600 dark:text-red-400">
        Não foi possível carregar o saldo mensal.{" "}
        <button type="button" className="underline" onClick={() => (setFailed(false), setAttempt((n) => n + 1))}>
          Carregar de novo
        </button>
      </p>
    );
  }
  if (!months) return <p className="text-sm text-gray-400">Carregando o saldo mensal...</p>;

  const total = months.reduce(
    (acc, m) => ({ new: acc.new + m.new, unsubscribed: acc.unsubscribed + m.unsubscribed, net: acc.net + m.net }),
    { new: 0, unsubscribed: 0, net: 0 }
  );
  if (total.new === 0 && total.unsubscribed === 0) {
    return <p className="text-sm text-gray-400">Sem entradas nem saídas nos últimos 12 meses.</p>;
  }
  const max = Math.max(...months.map((m) => Math.abs(m.net)), 1);
  const reasonsUsed = UNSUB_REASONS.filter((r) => months.some((m) => m.byReason?.[r] > 0));

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600 dark:text-gray-300">
        12 meses: <strong className="tabular-nums">{total.new}</strong> entrada(s),{" "}
        <strong className="tabular-nums">{total.unsubscribed}</strong> saída(s), saldo{" "}
        <strong className={`tabular-nums ${total.net < 0 ? "text-red-600 dark:text-red-400" : "text-green-700 dark:text-green-400"}`}>
          {signed(total.net)}
        </strong>
        .
      </p>

      {/* Duas metades: acima da linha do zero o saldo positivo, abaixo o negativo */}
      <div className="flex gap-1 h-36" role="img" aria-label="Saldo de assinantes por mês nos últimos 12 meses">
        {months.map((m) => {
          const h = m.net === 0 ? 0 : Math.max((Math.abs(m.net) / max) * 90, 4);
          return (
            <div key={m.month} className="group relative flex-1 flex flex-col">
              <div className="flex-1 flex flex-col justify-end items-center border-b border-gray-300 dark:border-gray-600">
                {m.net > 0 && <div className="w-full max-w-8 rounded-t bg-green-600 dark:bg-green-500" style={{ height: `${h}%` }} />}
              </div>
              <div className="flex-1 flex flex-col items-center">
                {m.net < 0 && <div className="w-full max-w-8 rounded-b bg-red-600 dark:bg-red-500" style={{ height: `${h}%` }} />}
              </div>
              <div className="pointer-events-none absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block whitespace-nowrap rounded-md bg-gray-900 text-white text-xs px-2 py-1 shadow-sm z-10">
                {monthLabel(m.month)}: +{m.new} / −{m.unsubscribed} = {signed(m.net)}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-1">
        {months.map((m) => (
          <span key={m.month} className="flex-1 text-center text-[10px] text-gray-400 tabular-nums">
            {monthLabel(m.month)}
          </span>
        ))}
      </div>

      <details className="text-xs text-gray-500 dark:text-gray-300">
        <summary className="cursor-pointer">Ver em tabela, com o motivo das saídas</summary>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full">
            <thead>
              <tr className="text-left">
                <th className="py-1">Mês</th>
                <th>Entraram</th>
                <th>Saíram</th>
                {reasonsUsed.map((r) => (
                  <th key={r}>{UNSUB_REASON_LABELS[r]}</th>
                ))}
                <th>Saldo</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month} className="border-t border-gray-100 dark:border-gray-800 tabular-nums">
                  <td className="py-1">{monthLabel(m.month)}</td>
                  <td>{m.new}</td>
                  <td>{m.unsubscribed}</td>
                  {reasonsUsed.map((r) => (
                    <td key={r}>{m.byReason?.[r] ?? 0}</td>
                  ))}
                  <td>{signed(m.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
