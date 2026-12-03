// Lista "antes → depois" usada nas confirmações do Cockpit (meta mensal e agenda das rotinas)
export default function CockpitChanges({ lines }) {
  return (
    <dl className="text-sm space-y-2">
      {lines.map((l) => (
        <div key={l.field}>
          <dt className="font-medium">{l.field}</dt>
          <dd className="tabular-nums">
            <span className="text-gray-500 dark:text-gray-400 line-through">{l.before}</span>
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> passa para </span>
            <strong>{l.after}</strong>
          </dd>
        </div>
      ))}
    </dl>
  );
}
