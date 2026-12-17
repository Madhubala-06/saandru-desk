'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Files, Inbox } from 'lucide-react'
import { paletteItemsAction } from '@/app/actions/search'
import { STATUS_LABELS } from '@/lib/labels'
import type { PaletteItem } from '@/lib/queries'
import { cn } from '@/lib/utils'
import { OPEN_PALETTE_EVENT as OPEN_EVENT } from './command-palette-trigger'
import { useT } from './lang-provider'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command'

// Ctrl/Cmd+K: search applications by name or reference number and jump to them. The list is
// fetched once per page load through a server action that applies the role's scope.
// Loaded on demand by LazyCommandPalette (command-palette-trigger.tsx), which mounts it open.
export function CommandPalette({ showAll, initiallyOpen = false }: { showAll: boolean; initiallyOpen?: boolean }) {
  const { t, lang } = useT()
  const router = useRouter()
  const [open, setOpen] = useState(initiallyOpen)
  const [items, setItems] = useState<PaletteItem[] | null>(null)
  const [error, setError] = useState(false)

  const load = useCallback(() => {
    setError(false)
    paletteItemsAction()
      .then(setItems)
      .catch(() => setError(true))
  }, [])

  // First mount comes from a request to open: fetch the list straight away.
  useEffect(() => {
    if (!initiallyOpen) return
    paletteItemsAction()
      .then(setItems)
      .catch(() => setError(true))
  }, [initiallyOpen])

  const show = useCallback(() => {
    setOpen(true)
    load()
  }, [load])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (open) setOpen(false)
        else show()
      }
    }
    document.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_EVENT, show)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_EVENT, show)
    }
  }, [open, show])

  function go(href: string) {
    setOpen(false)
    router.push(href)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={t('palette.title')}
      description={t('palette.placeholder')}
      className="top-[12vh] translate-y-0 sm:max-w-xl"
      showCloseButton={false}
    >
      <CommandInput placeholder={t('palette.placeholder')} />
      <CommandList className="max-h-[min(60vh,420px)]">
        <CommandEmpty>{error ? t('palette.error') : items ? t('palette.empty') : t('palette.loading')}</CommandEmpty>
        <CommandGroup heading={t('palette.pages')}>
          <CommandItem value={`page ${t('nav.queue')} queue`} onSelect={() => go('/')}>
            <Inbox aria-hidden />
            {t('nav.queue')}
          </CommandItem>
          {showAll && (
            <CommandItem value={`page ${t('nav.all')} all applications`} onSelect={() => go('/applications')}>
              <Files aria-hidden />
              {t('nav.all')}
            </CommandItem>
          )}
        </CommandGroup>
        {items && items.length > 0 && (
          <CommandGroup heading={t('palette.applications')}>
            {items.map((a) => (
              <CommandItem
                key={a.id}
                value={`${a.refNo} ${a.applicantNameTa} ${a.applicantName} ${a.villageEn}`}
                onSelect={() => go(`/applications/${a.id}`)}
              >
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    a.status === 'APPROVED'
                      ? 'bg-green-600'
                      : a.status === 'REJECTED'
                        ? 'bg-red-600'
                        : a.status === 'RETURNED'
                          ? 'bg-amber-500'
                          : 'bg-zinc-400',
                  )}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">
                  {lang === 'en' ? (
                    <>
                      <span>{a.applicantName}</span>{' '}
                      <span className="text-[13px] text-muted" lang="ta">
                        {a.applicantNameTa}
                      </span>
                    </>
                  ) : (
                    <>
                      <span lang="ta">{a.applicantNameTa}</span>{' '}
                      <span className="text-[13px] text-muted">{a.applicantName}</span>
                    </>
                  )}
                </span>
                <span className="hidden text-xs text-muted sm:inline">{STATUS_LABELS[a.status][lang]}</span>
                <span className="font-mono text-[11px] text-muted">{a.refNo.split('/').pop()}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
