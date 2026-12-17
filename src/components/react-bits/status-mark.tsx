import { cn } from '@/lib/utils'

export type StepState = 'idle' | 'current' | 'done'

// Step marker for the workflow stepper, adapted from React Bits "Status Mark" (MIT + Commons
// Clause, see README): a dashed ring for steps not reached, a partial arc for the current step,
// and a filled ring with a check for finished steps. The original animates between states with
// `motion`; here the states are static SVG (rendered on the server, no JavaScript), and only the
// check draws in once, which is turned off under prefers-reduced-motion by globals.css.
const R = 8
const C = 2 * Math.PI * R
const DASHES = 8
const P = C / DASHES

export function StatusMark({ state, className }: { state: StepState; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width={16} height={16} aria-hidden className={cn('shrink-0 overflow-visible', className)}>
      {state === 'idle' && (
        <circle
          cx="10"
          cy="10"
          r={R}
          fill="none"
          className="stroke-zinc-300"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray={`${P * 0.32} ${P * 0.68}`}
        />
      )}
      {state === 'current' && (
        <>
          <circle cx="10" cy="10" r={R} fill="white" className="stroke-brand-700/20" strokeWidth="2" />
          <circle
            cx="10"
            cy="10"
            r={R}
            fill="none"
            className="stroke-brand-700"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={`${C * 0.4} ${C}`}
            transform="rotate(-90 10 10)"
          />
          <circle cx="10" cy="10" r="2.5" className="fill-brand-700" />
        </>
      )}
      {state === 'done' && (
        <>
          <circle cx="10" cy="10" r={R + 1} className="fill-zinc-800" />
          <path
            d="M6.4 10.2 8.9 12.6 13.8 7.6"
            fill="none"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            className="[stroke-dasharray:1] [animation:sm-draw_320ms_cubic-bezier(.23,1,.32,1)_both]"
          />
        </>
      )}
    </svg>
  )
}
