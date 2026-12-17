'use client'

import { useState } from 'react'
import Form from 'next/form'
import Link from 'next/link'
import { Check, ChevronsUpDown, Search } from 'lucide-react'
import { STATUS_LABELS } from '@/lib/labels'
import type { MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { STATUSES } from '@/lib/workflow'
import { useT } from './lang-provider'
import { Button } from './ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command'
import { Input } from './ui/input'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

const URGENCIES = ['overdue', 'soon', 'ok', 'paused', 'closed'] as const

type Village = { village: string; villageEn: string }

// Filters for the Tahsildar's "All applications" page, as one toolbar row. It is a plain GET
// form, so the filtering itself still happens on the server from the URL (?q=&status=&urgency=&village=).
export function ApplicationFilters({
  villages,
  initial,
}: {
  villages: Village[]
  initial: { q?: string; status?: string; urgency?: string; village?: string }
}) {
  const { t, lang } = useT()
  const [status, setStatus] = useState(initial.status ?? 'ALL')
  const [urgency, setUrgency] = useState(initial.urgency ?? 'ALL')
  const [village, setVillage] = useState(initial.village ?? '')
  const filtered = !!(initial.q || initial.status || initial.urgency || initial.village)

  return (
    <Form action="/applications" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center" role="search">
      <div className="relative sm:w-64">
        <label htmlFor="filter-q" className="sr-only">
          {t('filter.search')}
        </label>
        <Search
          size={14}
          className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <Input
          id="filter-q"
          name="q"
          defaultValue={initial.q}
          placeholder={t('filter.searchPlaceholder')}
          className="pl-8"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Select name="status" value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label={t('filter.status')} className="w-full sm:w-44">
            <span className="text-muted">{t('filter.status')}:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('filter.all')}</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s][lang]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select name="urgency" value={urgency} onValueChange={setUrgency}>
          <SelectTrigger aria-label={t('filter.urgency')} className="w-full sm:w-44">
            <span className="text-muted">{t('filter.urgency')}:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('filter.all')}</SelectItem>
            {URGENCIES.map((u) => (
              <SelectItem key={u} value={u}>
                {t(`urg.${u}` as MessageKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="sm:w-48">
        <VillageCombobox villages={villages} value={village} onChange={setVillage} />
        {village && <input type="hidden" name="village" value={village} />}
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="flex-1 sm:flex-none">
          {t('filter.apply')}
        </Button>
        {filtered && (
          <Button asChild variant="ghost" className="flex-1 text-muted sm:flex-none">
            <Link href="/applications">{t('filter.clear')}</Link>
          </Button>
        )}
      </div>
    </Form>
  )
}

// Searchable village picker (shadcn/ui combobox pattern: Popover + Command).
function VillageCombobox({
  villages,
  value,
  onChange,
}: {
  villages: Village[]
  value: string
  onChange: (v: string) => void
}) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const selected = villages.find((v) => v.villageEn === value)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={t('filter.village')}
          className="w-full justify-between border-input px-2.5 text-left font-normal"
        >
          <span className="truncate">
            <span className="text-muted">{t('filter.village')}:</span>{' '}
            {selected ? <span lang="ta">{selected.village}</span> : t('filter.all')}
          </span>
          <ChevronsUpDown className="text-muted" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder={t('filter.searchVillage')} />
          <CommandList>
            <CommandEmpty>{t('filter.noVillage')}</CommandEmpty>
            <CommandGroup>
              {[{ village: '', villageEn: '' }, ...villages].map((v) => (
                <CommandItem
                  key={v.villageEn || 'all'}
                  value={v.villageEn ? `${v.village} ${v.villageEn}` : `${t('filter.all')} all`}
                  onSelect={() => {
                    onChange(v.villageEn)
                    setOpen(false)
                  }}
                >
                  <Check className={cn(value === v.villageEn ? 'opacity-100' : 'opacity-0')} aria-hidden />
                  {v.villageEn ? (
                    <span>
                      <span lang="ta">{v.village}</span> <span className="text-muted">{v.villageEn}</span>
                    </span>
                  ) : (
                    t('filter.all')
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
