import { setTheme, useTheme, type ThemePref } from '@/lib/theme'

const OPTIONS: { value: ThemePref; label: string; icon: string }[] = [
  { value: 'light', label: 'Light theme', icon: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z' },
  { value: 'system', label: 'Match system', icon: 'M3 5h18v11H3zM8 20h8M12 16v4' },
  { value: 'dark', label: 'Dark theme', icon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z' },
]

export function ThemeToggle() {
  const pref = useTheme()
  return (
    <div className="inline-flex rounded-lg border border-slate-800 p-0.5" role="radiogroup" aria-label="Theme">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={pref === o.value}
          aria-label={o.label}
          title={o.label}
          onClick={() => setTheme(o.value)}
          className={`rounded-md p-1.5 ${pref === o.value ? 'bg-slate-800 text-slate-50' : 'text-slate-500 hover:text-slate-200'}`}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={o.icon} />
          </svg>
        </button>
      ))}
    </div>
  )
}
