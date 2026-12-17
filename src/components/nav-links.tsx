'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Files, Inbox, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { openCommandPalette } from './command-palette-trigger'

export type NavItem = { href: string; label: string; short: string; icon: 'queue' | 'all'; count?: number }

const ICONS = { queue: Inbox, all: Files }

// Exact match only: /applications/[id] is a single file, not the "All" list.
function useActive() {
  const pathname = usePathname()
  return (href: string) => pathname === href
}

export function SidebarNav({ items, label, className }: { items: NavItem[]; label: string; className?: string }) {
  const isActive = useActive()
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-col gap-px">
        {items.map((l) => {
          const Icon = ICONS[l.icon]
          const active = isActive(l.href)
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-8 items-center gap-2.5 rounded-md px-2 text-sm',
                  active ? 'bg-white font-medium text-brand-700 ring-1 ring-line' : 'text-zinc-700 hover:bg-zinc-100',
                )}
              >
                <Icon size={15} className={active ? 'text-brand-700' : 'text-muted'} aria-hidden />
                <span className="flex-1 truncate">{l.label}</span>
                {l.count !== undefined && <span className="text-xs text-muted tabular-nums">{l.count}</span>}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function MobileTabs({ items, label, searchLabel }: { items: NavItem[]; label: string; searchLabel: string }) {
  const isActive = useActive()
  const tab = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] leading-tight'
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {items.map((l) => {
        const Icon = ICONS[l.icon]
        const active = isActive(l.href)
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? 'page' : undefined}
            className={cn(tab, active ? 'font-medium text-brand-700' : 'text-muted')}
          >
            <span className="relative">
              <Icon size={19} aria-hidden />
              {!!l.count && (
                <span className="absolute -top-1.5 left-3.5 rounded-sm bg-zinc-900 px-1 text-[10px] leading-4 font-medium text-white tabular-nums">
                  {l.count}
                </span>
              )}
            </span>
            {l.short}
          </Link>
        )
      })}
      <button type="button" onClick={openCommandPalette} className={cn(tab, 'text-muted')}>
        <Search size={19} aria-hidden />
        {searchLabel}
      </button>
    </nav>
  )
}
