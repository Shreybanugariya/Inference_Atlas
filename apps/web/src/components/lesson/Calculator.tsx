export interface CalcLine {
  label: string
  formula: string
  result: string
  emphasis?: boolean
}

/** Shows each formula with the live numbers substituted, so the math is never hidden. */
export function Calculator({ lines }: { lines: CalcLine[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/60">
      <table className="w-full text-left text-sm">
        <tbody>
          {lines.map((l) => (
            <tr key={l.label} className="border-b border-slate-800/80 last:border-0">
              <th scope="row" className="px-3 py-2 align-top font-normal whitespace-nowrap text-slate-400">
                {l.label}
              </th>
              <td className="px-3 py-2 font-mono text-xs text-slate-400">{l.formula}</td>
              <td className={`px-3 py-2 text-right font-mono whitespace-nowrap ${l.emphasis ? 'font-semibold text-slate-50' : 'text-slate-200'}`}>
                {l.result}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
