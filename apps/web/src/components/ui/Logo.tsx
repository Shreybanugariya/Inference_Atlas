/** The Atlas mark: a token enters, crosses a weight matrix, and leaves as a new token. */
export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0b1222" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" fill="none" stroke="#1e2a44" />
      {[10, 14.5, 19].map((x) =>
        [10, 14.5, 19].map((y) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="3.2" height="3.2" rx="0.8" fill={x === 14.5 && y === 14.5 ? '#f59e0b' : '#60a5fa'} opacity={x === 14.5 || y === 14.5 ? 1 : 0.55} />
        )),
      )}
      <path d="M5.5 16.1H9.4M22.8 16.1h3.7" stroke="#22d3ee" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="5" cy="16.1" r="2.1" fill="#22d3ee" />
      <circle cx="27" cy="16.1" r="2.1" fill="#34d399" />
    </svg>
  )
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-semibold tracking-tight text-slate-50">
        Inference <span className="text-sky-400">Atlas</span>
      </span>
    </span>
  )
}
