'use client'

import { useEffect, useRef, type ReactNode } from 'react'

// j / k (or arrow keys once a row has focus) move between rows; Enter opens the focused row
// because every row is a link.
export function ListKeyNav({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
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
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
