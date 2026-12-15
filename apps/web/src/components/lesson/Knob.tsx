import { useId } from 'react'

interface RangeProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format?: (v: number) => string
  /** Map slider position to value (e.g. powers of two). */
  scale?: { toValue: (pos: number) => number; toPos: (v: number) => number }
}

export function RangeKnob({ label, value, min, max, step = 1, onChange, format = String, scale }: RangeProps) {
  const id = useId()
  const pos = scale ? scale.toPos(value) : value
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <label htmlFor={id} className="text-slate-400">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-slate-100">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={pos}
        onChange={(e) => onChange(scale ? scale.toValue(Number(e.target.value)) : Number(e.target.value))}
        className="accent-sky-400"
      />
    </div>
  )
}

interface SelectProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}

export function SelectKnob<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm text-slate-400">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

/** Powers of two between 2^minExp and 2^maxExp, for context lengths and batch sizes. */
export const pow2Scale = {
  toValue: (pos: number) => 2 ** pos,
  toPos: (v: number) => Math.log2(v),
}
