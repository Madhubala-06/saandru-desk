'use client'

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'

// j / k (or arrow keys once a row has focus) move between rows; Enter opens the focused row
// because every row is a link. A thin accent bar glides to the focused row, and the row under
// the pointer gets a soft spotlight that follows it (Spotlight Card idea from React Bits, done
// with two CSS variables and one listener for the whole list; see .row-spot in globals.css).
export function ListKeyNav({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [bar, setBar] = useState<{ top: number; height: number } | null>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const onFocus = (e: FocusEvent) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-row]')
      if (!row) return
      const r = row.getBoundingClientRect()
      const base = root.getBoundingClientRect()
      setBar({ top: r.top - base.top, height: r.height })
    }
    const onBlur = (e: FocusEvent) => {
      if (!root.contains(e.relatedTarget as Node | null)) setBar(null)
    }
    root.addEventListener('focusin', onFocus)
    root.addEventListener('focusout', onBlur)
    return () => {
      root.removeEventListener('focusin', onFocus)
      root.removeEventListener('focusout', onBlur)
    }
  }, [])
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-row]')
    if (!row) return
    const r = row.getBoundingClientRect()
    row.style.setProperty('--spot-x', `${e.clientX - r.left}px`)
    row.style.setProperty('--spot-y', `${e.clientY - r.top}px`)
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="listbox"]'))
        return
      const root = ref.current
      if (!root) return
      const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-row]'))
      if (!rows.length) return
      const index = rows.findIndex((r) => r === document.activeElement)
      const inList = index !== -1
      const down = e.key === 'j' || (inList && e.key === 'ArrowDown')
      const up = e.key === 'k' || (inList && e.key === 'ArrowUp')
      if (!down && !up) return
      e.preventDefault()
      const next = !inList ? 0 : Math.min(rows.length - 1, Math.max(0, index + (down ? 1 : -1)))
      rows[next].focus()
      rows[next].scrollIntoView({ block: 'nearest' })
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div ref={ref} className={`relative ${className ?? ''}`} onPointerMove={onPointerMove}>
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute left-0 w-0.5 rounded-full bg-brand-600 transition-[top,height,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
        style={{ top: bar?.top ?? 0, height: bar?.height ?? 0, opacity: bar ? 1 : 0 }}
      />
    </div>
  )
}
