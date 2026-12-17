'use client'

import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

// "Working" status with a live stopwatch, adapted from React Bits "Lattice Loader"
// (MIT + Commons Clause, see README): a 3x3 grid of small dots lit in an orbit, the label, and
// elapsed seconds. Trimmed to the one pattern used here; no glow, no done/error morph (the
// caller swaps the row for the result). Under reduced motion the dots stay still.
const ORBIT: (number | null)[] = [0, 1, 2, 7, null, 3, 6, 5, 4]
const STEP_MS = 108
const CYCLE_MS = STEP_MS * 8

const STYLE = `
@keyframes ll-on{0%,100%{opacity:.18;transform:scale(.78)}18%,42%{opacity:1;transform:scale(1)}62%{opacity:.18;transform:scale(.78)}}
.ll-dot{opacity:.18;animation:ll-on ${CYCLE_MS}ms cubic-bezier(.4,0,.3,1) infinite}
@media (prefers-reduced-motion: reduce){.ll-dot{animation:none;opacity:.55;transform:none}}
`

export const formatElapsed = (ms: number) => `${(Math.floor(ms / 100) / 10).toFixed(1)}s`

export function LatticeLoader({ label, className }: { label: ReactNode; className?: string }) {
  const timer = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const start = performance.now()
    const id = window.setInterval(() => {
      if (timer.current) timer.current.textContent = formatElapsed(performance.now() - start)
    }, 100)
    return () => window.clearInterval(id)
  }, [])
  return (
    <span role="status" className={cn('inline-flex items-center gap-2.5 text-[13px] text-muted', className)}>
      <style>{STYLE}</style>
      <span aria-hidden className="grid grid-cols-[repeat(3,4px)] gap-[2px] text-brand-700">
        {ORBIT.map((unit, i) => (
          <span
            key={i}
            className={cn('size-1 rounded-full bg-current', unit === null ? 'opacity-[.08]' : 'll-dot')}
            style={unit === null ? undefined : { animationDelay: `${unit * STEP_MS - CYCLE_MS * 2}ms` }}
          />
        ))}
      </span>
      <span>{label}</span>
      <span ref={timer} aria-hidden className="font-mono text-xs text-zinc-500 tabular-nums">
        0.0s
      </span>
    </span>
  )
}
