import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { HardwareStation, JourneyStation } from '@/content/curriculum'

export const JOURNEY_STATIONS: { id: JourneyStation; n: number; label: string; href?: string }[] = [
  { id: 'prompt', n: 1, label: 'Prompt' },
  { id: 'template', n: 2, label: 'Chat template', href: '/inference/tokenization' },
  { id: 'tokenize', n: 3, label: 'Tokenizer', href: '/inference/tokenization' },
  { id: 'embed', n: 4, label: 'Embedding', href: '/inference/embeddings' },
  { id: 'blocks', n: 5, label: 'N x blocks', href: '/inference/transformer-block' },
  { id: 'lmhead', n: 6, label: 'LM head', href: '/inference/logits-sampling' },
  { id: 'sample', n: 7, label: 'Sampling', href: '/inference/logits-sampling' },
  { id: 'detok', n: 8, label: 'Detokenize', href: '/inference/logits-sampling' },
  { id: 'loop', n: 9, label: 'Loop (decode)', href: '/inference/decode' },
]

export const HARDWARE_STATIONS: { id: HardwareStation; label: string }[] = [
  { id: 'storage', label: 'Disk' },
  { id: 'host', label: 'CPU + RAM' },
  { id: 'pcie', label: 'PCIe' },
  { id: 'hbm', label: 'HBM' },
  { id: 'l2', label: 'L2' },
  { id: 'sm', label: 'SMs' },
  { id: 'tensor', label: 'Tensor Cores' },
  { id: 'nvlink', label: 'NVLink' },
  { id: 'network', label: 'Network' },
]

/** "Where you are" strip: the module's place in the prompt-to-output journey and the hardware stack. */
export function PipelineMap({ journey = [], hardware = [] }: { journey?: JourneyStation[]; hardware?: HardwareStation[] }) {
  return (
    <div className="not-prose my-4 flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
      <Row title="Journey">
        {JOURNEY_STATIONS.map((s, i) => {
          const on = journey.includes(s.id)
          return (
            <li key={s.id} className="flex items-center gap-1">
              <Link
                to="/journey"
                className={`flex items-center gap-1 rounded-md border px-1.5 py-1 text-[11px] whitespace-nowrap ${
                  on ? 'border-cyan-400/70 bg-cyan-400/10 text-cyan-100' : 'border-slate-800 text-slate-500 hover:text-slate-300'
                }`}
                aria-current={on ? 'step' : undefined}
                data-on={on}
              >
                <span className="font-mono">{s.n}</span>
                {s.label}
              </Link>
              {i < JOURNEY_STATIONS.length - 1 && <span className="text-slate-700" aria-hidden>&rsaquo;</span>}
            </li>
          )
        })}
      </Row>
      {hardware.length > 0 && (
        <Row title="Hardware">
          {HARDWARE_STATIONS.map((s, i) => {
            const on = hardware.includes(s.id)
            return (
              <li key={s.id} className="flex items-center gap-1">
                <span
                  data-on={on}
                  className={`rounded-md border px-1.5 py-1 text-[11px] whitespace-nowrap ${
                    on ? 'border-violet-400/70 bg-violet-400/10 text-violet-100' : 'border-slate-800 text-slate-500'
                  }`}
                >
                  {s.label}
                </span>
                {i < HARDWARE_STATIONS.length - 1 && <span className="text-slate-700" aria-hidden>&rsaquo;</span>}
              </li>
            )
          })}
        </Row>
      )}
    </div>
  )
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLOListElement>(null)
  useEffect(() => {
    // On narrow screens, scroll the first highlighted station into view.
    const ol = ref.current
    const first = ol?.querySelector<HTMLElement>('[data-on="true"]')
    if (ol && first) ol.scrollLeft = Math.max(0, first.offsetLeft - ol.offsetLeft - 24)
  }, [])
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 shrink-0 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{title}</span>
      <ol ref={ref} className="flex items-center gap-1 overflow-x-auto pb-1">{children}</ol>
    </div>
  )
}
