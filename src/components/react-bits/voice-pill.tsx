'use client'

import { useEffect, useRef } from 'react'
import { Mic } from 'lucide-react'
import { cn } from '@/lib/utils'

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// Dictation button with a recording timer, adapted from React Bits "Voice Pill"
// (MIT + Commons Clause, see README). Kept: the mic icon turning into a stop square, the timer
// that appears while recording, Enter / Space / click to toggle. Dropped: the pill shape, the
// simulated waveform, hold-to-talk and slide-to-cancel. Recording state is controlled by the
// caller, which runs the speech recognition.
export function VoicePill({
  listening,
  onToggle,
  label,
  stopLabel,
  status,
  disabled,
}: {
  listening: boolean
  onToggle: () => void
  label: string
  stopLabel: string
  status: string
  disabled?: boolean
}) {
  const timer = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!listening) return
    const start = performance.now()
    if (timer.current) timer.current.textContent = '0:00'
    const id = window.setInterval(() => {
      if (timer.current) timer.current.textContent = clock(performance.now() - start)
    }, 250)
    return () => window.clearInterval(id)
  }, [listening])

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={listening}
      data-state={listening ? 'listening' : 'idle'}
      className={cn(
        'inline-flex min-h-10 items-center gap-2 rounded-md border px-2.5 text-[13px] transition-colors sm:min-h-8',
        'disabled:cursor-not-allowed disabled:opacity-50',
        listening ? 'border-red-200 bg-red-50/60 text-red-800' : 'border-zinc-300 bg-white text-ink hover:bg-zinc-50',
      )}
    >
      <span className="grid size-4 place-items-center" aria-hidden>
        {listening ? <span className="size-2.5 rounded-[2px] bg-red-600" /> : <Mic size={15} className="text-muted" />}
      </span>
      {listening ? (
        <>
          <span ref={timer} className="font-mono text-xs tabular-nums" aria-hidden>
            0:00
          </span>
          <span>{status}</span>
          <span className="sr-only">{stopLabel}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </button>
  )
}
