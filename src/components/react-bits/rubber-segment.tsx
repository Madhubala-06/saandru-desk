'use client'

import type { MouseEvent, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type SegmentItem = { value: string; label: ReactNode; lang?: string }

// Segmented control with a thumb that glides to the chosen option. Adapted from React Bits
// "Rubber Segment" (MIT + Commons Clause, see README): the original drags, stretches and
// squashes the thumb with `motion`; this keeps only the glide, done with a CSS transform
// (no extra JavaScript, and it stops moving under prefers-reduced-motion via globals.css).
//
// Each option is a submit button carrying `name=value`, so inside a <form> it still works
// without JavaScript. With JavaScript, `onSelect` handles the click instead.
export function RubberSegment({
  items,
  value,
  onSelect,
  name,
  label,
  className,
  tone = 'light',
}: {
  items: SegmentItem[]
  value: string
  onSelect: (value: string) => void
  name: string
  label: string
  className?: string
  tone?: 'light' | 'dark'
}) {
  const index = Math.max(
    0,
    items.findIndex((i) => i.value === value),
  )
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'relative isolate inline-grid auto-cols-fr grid-flow-col rounded-md border p-0.5 text-[13px]',
        tone === 'dark' ? 'border-white/15 bg-white/5' : 'border-line bg-white',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute inset-y-0.5 left-0.5 -z-10 rounded-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
          tone === 'dark' ? 'bg-white' : 'bg-zinc-900',
        )}
        style={{ width: `calc((100% - 4px) / ${items.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="submit"
            name={name}
            value={item.value}
            lang={item.lang}
            aria-pressed={active}
            onClick={(e: MouseEvent<HTMLButtonElement>) => {
              e.preventDefault()
              onSelect(item.value)
            }}
            className={cn(
              'min-h-9 rounded-sm px-2.5 font-medium whitespace-nowrap transition-colors duration-150 sm:min-h-7',
              tone === 'dark'
                ? active
                  ? 'text-zinc-950'
                  : 'text-white/60 hover:text-white'
                : active
                  ? 'text-white'
                  : 'text-muted hover:text-ink',
            )}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
