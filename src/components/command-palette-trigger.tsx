'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import { Search } from 'lucide-react'

export const OPEN_PALETTE_EVENT = 'saandru:open-palette'

export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))
}

const loadPalette = () => import('./command-palette')
const CommandPalette = dynamic(() => loadPalette().then((m) => m.CommandPalette), { ssr: false })

// The command palette (cmdk + dialog) is only downloaded the first time it is opened with
// Ctrl/Cmd+K or the search button, and warmed up when the pointer or focus reaches the button.
export function LazyCommandPalette({ showAll }: { showAll: boolean }) {
  const [requested, setRequested] = useState(false)
  useEffect(() => {
    if (requested) return
    const open = () => setRequested(true)
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open()
      }
    }
    document.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_PALETTE_EVENT, open)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_PALETTE_EVENT, open)
    }
  }, [requested])
  return requested ? <CommandPalette showAll={showAll} initiallyOpen /> : null
}

export function SearchButton({ label }: { label: string }) {
  const mac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => true,
  )
  return (
    <button
      type="button"
      onClick={openCommandPalette}
      onPointerEnter={loadPalette}
      onFocus={loadPalette}
      className="flex min-h-8 w-full items-center gap-2 rounded-md border border-line bg-white px-2 text-sm text-muted hover:text-ink"
    >
      <Search size={14} aria-hidden />
      <span className="flex-1 text-left">{label}</span>
      <kbd className="font-sans text-[11px] text-zinc-400">{mac ? '⌘K' : 'Ctrl K'}</kbd>
    </button>
  )
}
