'use client'

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '@/lib/utils'

type Phase = 'idle' | 'holding' | 'done'
export type HoldTone = 'brand' | 'red'

const HIT_PAD = 10
const RELEASE_MS = 200

const TONES: Record<HoldTone, { base: string; fill: string }> = {
  brand: { base: 'border-brand-700 text-brand-800', fill: 'bg-brand-700 text-white' },
  red: { base: 'border-red-700 text-red-800', fill: 'bg-red-700 text-white' },
}

// Under reduced motion the fill fades in instead of sweeping across.
const STYLE = `
.hb-fill{clip-path:inset(0 calc((1 - var(--hb-p, 0)) * 100%) 0 0)}
@media (prefers-reduced-motion: reduce){.hb-fill{clip-path:none;opacity:var(--hb-p, 0)}}
`

// Press-and-hold button for final, irreversible decisions. Adapted from React Bits
// "Hold Button" (MIT + Commons Clause, see README): same gesture model (pointer hold with
// drift cancel, Enter / Space hold for keyboards, Escape / blur / tab switch cancel, fill driven
// by requestAnimationFrame on a CSS variable), restyled to the app's flat buttons, without the
// wave crest, glow or press scale.
export function HoldButton({
  children,
  doneLabel,
  hint,
  holdMs = 1000,
  tone = 'brand',
  disabled = false,
  onHold,
  className,
}: {
  children: React.ReactNode
  doneLabel: React.ReactNode
  hint: string
  holdMs?: number
  tone?: HoldTone
  disabled?: boolean
  onHold: () => void
  className?: string
}) {
  const [phase, setPhase] = useState<Phase>('idle')
  const button = useRef<HTMLButtonElement>(null)
  const phaseRef = useRef<Phase>('idle')
  const input = useRef<'pointer' | 'key' | null>(null)
  const pointer = useRef<{ id: number | null; rect: DOMRect | null }>({ id: null, rect: null })
  const raf = useRef(0)
  const progress = useRef(0)
  const onHoldRef = useRef(onHold)
  const hintId = useId()

  useEffect(() => {
    onHoldRef.current = onHold
  }, [onHold])

  const go = (next: Phase) => {
    phaseRef.current = next
    setPhase(next)
  }

  const paint = (p: number) => {
    progress.current = p
    button.current?.style.setProperty('--hb-p', p.toFixed(4))
  }

  // Moves the fill to `target`. Filling is linear (it shows how long is left); emptying eases out.
  const animateTo = (target: 0 | 1, duration: number, done?: () => void) => {
    cancelAnimationFrame(raf.current)
    const from = progress.current
    let t0 = -1
    const step = (now: number) => {
      if (t0 < 0) t0 = now
      const t = duration > 0 ? Math.min(1, (now - t0) / duration) : 1
      const eased = target === 1 ? t : 1 - Math.pow(1 - t, 3)
      paint(from + (target - from) * eased)
      if (t < 1) raf.current = requestAnimationFrame(step)
      else done?.()
    }
    raf.current = requestAnimationFrame(step)
  }

  const begin = (kind: 'pointer' | 'key') => {
    if (disabled || phaseRef.current !== 'idle') return false
    input.current = kind
    go('holding')
    animateTo(1, holdMs * (1 - progress.current), () => {
      if (phaseRef.current !== 'holding') return
      go('done')
      onHoldRef.current()
    })
    return true
  }

  const release = () => {
    if (phaseRef.current !== 'holding') return
    input.current = null
    pointer.current.id = null
    go('idle')
    animateTo(0, RELEASE_MS)
  }

  const releaseRef = useRef(release)
  useEffect(() => {
    releaseRef.current = release
  })

  useEffect(() => {
    if (disabled) releaseRef.current()
  }, [disabled])

  // Leaving the window or switching tabs while holding cancels the hold.
  useEffect(() => {
    if (phase !== 'holding') return
    const cancel = () => releaseRef.current()
    const onVisibility = () => document.hidden && cancel()
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [phase])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !e.isPrimary || pointer.current.id !== null) return
    if (!begin('pointer')) return
    e.currentTarget.focus({ preventScroll: true })
    pointer.current = { id: e.pointerId, rect: e.currentTarget.getBoundingClientRect() }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
  }
  const endPointer = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== pointer.current.id) return
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}
    release()
  }
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const r = pointer.current.rect
    if (e.pointerId !== pointer.current.id || !r) return
    const out =
      e.clientX < r.left - HIT_PAD ||
      e.clientX > r.right + HIT_PAD ||
      e.clientY < r.top - HIT_PAD ||
      e.clientY > r.bottom + HIT_PAD
    if (out) endPointer(e)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Escape' && phaseRef.current === 'holding') {
      e.preventDefault()
      e.stopPropagation()
      release()
      return
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) begin('key')
    }
  }
  const onKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && input.current === 'key') {
      e.preventDefault()
      release()
    }
  }

  const colors = TONES[tone]
  const label = (text: React.ReactNode) => (
    <span className="col-start-1 row-start-1 inline-flex items-center gap-1.5 whitespace-nowrap">{text}</span>
  )
  const content = phase === 'done' ? doneLabel : children

  return (
    <>
      <style>{STYLE}</style>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        data-phase={phase}
        aria-describedby={hintId}
        style={{ '--hb-p': 0 } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
        onBlur={release}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(
          'relative isolate inline-grid min-h-11 touch-manipulation place-items-center overflow-hidden rounded-md border bg-white px-3.5 text-sm font-medium select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] sm:min-h-9',
          'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
          'disabled:cursor-not-allowed disabled:opacity-50',
          colors.base,
          className,
        )}
      >
        {label(content)}
        <span
          aria-hidden
          className={cn('hb-fill pointer-events-none absolute inset-0 grid place-items-center', colors.fill)}
        >
          {label(content)}
        </span>
      </button>
      <span id={hintId} className="sr-only">
        {hint}
      </span>
    </>
  )
}
