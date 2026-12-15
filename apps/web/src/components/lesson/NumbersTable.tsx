export interface NumberRow {
  what: string
  value: string
  source?: string
  sourceLabel?: string
}

export function NumbersTable({ rows }: { rows: NumberRow[] }) {
  return (
    <div className="not-prose my-6 overflow-x-auto rounded-lg border border-slate-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-900 text-xs tracking-wide text-slate-400 uppercase">
          <tr>
            <th className="px-3 py-2 font-medium">What</th>
            <th className="px-3 py-2 font-medium">Value</th>
            <th className="px-3 py-2 font-medium">Source</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.what} className="border-t border-slate-800">
              <td className="px-3 py-2 text-slate-300">{r.what}</td>
              <td className="px-3 py-2 font-mono text-slate-100">{r.value}</td>
              <td className="px-3 py-2 text-slate-400">
                {r.source ? (
                  <a href={r.source} target="_blank" rel="noreferrer" className="underline decoration-slate-600 underline-offset-2 hover:text-sky-300">
                    {r.sourceLabel ?? 'source'}
                  </a>
                ) : (
                  r.sourceLabel ?? 'derived'
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
