'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'

export function NavLinks({
  links,
  className,
}: {
  links: { href: string; ta: string; en: string }[]
  className?: string
}) {
  const pathname = usePathname()
  return (
    <nav aria-label="முதன்மை (main)" className={clsx('flex items-center gap-1', className)}>
      {links.map((l) => {
        // Exact match only: /applications/[id] is a single file, not the "All" list.
        const active = pathname === l.href
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? 'page' : undefined}
            className={clsx(
              'flex min-h-11 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap',
              active ? 'bg-white/15 text-white' : 'text-brand-100 hover:bg-white/10 hover:text-white',
            )}
          >
            <span lang="ta">{l.ta}</span>
            <span className="ml-1 hidden text-xs text-brand-200 lg:inline">· {l.en}</span>
          </Link>
        )
      })}
    </nav>
  )
}
