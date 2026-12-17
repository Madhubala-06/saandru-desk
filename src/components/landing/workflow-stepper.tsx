'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

export type StepInfo = { name: string; role: string; does: string; ai: string; rules: string }

// The four workflow steps as tabs: a vertical list on wide screens, four columns on phones, and
// one panel with the chosen step. Keyboard: arrow keys move between steps (roving tabindex),
// Home / End jump to the first / last, Tab goes into the panel. The panel fades in with CSS only
// (tw-animate-css), which globals.css turns off under prefers-reduced-motion.
export function WorkflowStepper({
  steps,
  labels,
}: {
  steps: StepInfo[]
  labels: { list: string; step: string[]; does: string; ai: string; rules: string }
}) {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const move = (next: number) => {
    const i = (next + steps.length) % steps.length
    setActive(i)
    tabs.current[i]?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      ArrowDown: () => move(active + 1),
      ArrowRight: () => move(active + 1),
      ArrowUp: () => move(active - 1),
      ArrowLeft: () => move(active - 1),
      Home: () => move(0),
      End: () => move(steps.length - 1),
    }
    const run = keys[e.key]
    if (!run) return
    e.preventDefault()
    run()
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-10">
      <div
        role="tablist"
        aria-label={labels.list}
        aria-orientation="vertical"
        onKeyDown={onKeyDown}
        className="grid grid-cols-4 gap-px self-start overflow-hidden rounded-md border border-line bg-line lg:grid-cols-1 lg:gap-0 lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent"
      >
        {steps.map((s, i) => {
          const selected = i === active
          return (
            <button
              key={i}
              ref={(el) => {
                tabs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`step-tab-${i}`}
              aria-selected={selected}
              aria-controls={`step-panel-${i}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              className={cn(
                'group relative flex min-h-16 flex-col items-start gap-1 bg-white px-2.5 py-2.5 text-left outline-offset-[-2px] transition-colors duration-150',
                'lg:min-h-0 lg:flex-row lg:items-baseline lg:gap-3 lg:border-l-2 lg:px-4 lg:py-3',
                selected ? 'lg:border-brand-600 lg:bg-surface' : 'hover:bg-zinc-50 lg:border-line',
              )}
            >
              <span
                className={cn(
                  'font-mono text-[11px] tabular-nums transition-colors',
                  selected ? 'text-brand-700' : 'text-muted',
                )}
              >
                0{i + 1}
              </span>
              <span className="flex min-w-0 flex-col">
                <span
                  className={cn(
                    'text-[13px] leading-snug font-medium break-words lg:text-[15px]',
                    selected ? 'text-ink' : 'text-muted group-hover:text-ink',
                  )}
                >
                  {s.name}
                </span>
                <span className="hidden text-[13px] text-muted lg:block">{s.role}</span>
              </span>
              {/* Phones: a bar under the chosen column. */}
              <span
                aria-hidden
                className={cn(
                  'absolute inset-x-0 bottom-0 h-0.5 transition-colors lg:hidden',
                  selected ? 'bg-brand-600' : 'bg-transparent',
                )}
              />
            </button>
          )
        })}
      </div>

      {steps.map((s, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`step-panel-${i}`}
          aria-labelledby={`step-tab-${i}`}
          hidden={i !== active}
          tabIndex={0}
          className="rounded-md border border-line outline-offset-2"
        >
          <div className="animate-in duration-300 fade-in-0 slide-in-from-bottom-1">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
              <span className="flex gap-1" aria-hidden>
                {steps.map((_, j) => (
                  <span key={j} className={cn('h-1 w-6 rounded-full', j <= i ? 'bg-brand-600' : 'bg-zinc-200')} />
                ))}
              </span>
              <span className="text-[13px] text-muted">{labels.step[i]}</span>
            </div>
            <div className="px-4 pt-4 pb-2 sm:px-5">
              <h3 className="text-lg font-semibold">{s.name}</h3>
              <p className="text-sm text-muted">{s.role}</p>
            </div>
            <dl className="divide-y divide-line px-4 sm:px-5">
              <Row term={labels.does} text={s.does} />
              <Row term={labels.ai} text={s.ai} tag="AI" />
              <Row term={labels.rules} text={s.rules} />
            </dl>
          </div>
        </div>
      ))}
    </div>
  )
}

function Row({ term, text, tag }: { term: string; text: string; tag?: string }) {
  return (
    <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
      <dt className="flex items-center gap-2 text-[13px] font-medium text-muted">
        {term}
        {tag && (
          <span className="rounded-xs border border-brand-200 bg-brand-50 px-1 font-mono text-[10px] leading-4 text-brand-800">
            {tag}
          </span>
        )}
      </dt>
      <dd className="text-[15px] leading-relaxed">{text}</dd>
    </div>
  )
}
