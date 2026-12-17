'use client'

import { useState } from 'react'
import Form from 'next/form'
import Link from 'next/link'
import { Check, ChevronsUpDown, Search } from 'lucide-react'
import { STATUS_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { STATUSES } from '@/lib/workflow'
import { Bi, buttonStyles } from './ui'
import { Button } from './ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command'
import { Input } from './ui/input'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

const URGENCIES = [
  { value: 'overdue', ta: 'தாமதம்', en: 'Overdue' },
  { value: 'soon', ta: '3 நாளுக்குள்', en: 'Due soon' },
  { value: 'ok', ta: 'நேரம் உள்ளது', en: 'On track' },
  { value: 'paused', ta: 'ஆவணம் காத்திருப்பு', en: 'Returned' },
  { value: 'closed', ta: 'முடிந்தவை', en: 'Closed' },
]

type Village = { village: string; villageEn: string }

// Filters for the Tahsildar's "All applications" page. It is a plain GET form, so the
// filtering itself still happens on the server from the URL (?q=&status=&urgency=&village=).
export function ApplicationFilters({
  villages,
  initial,
}: {
  villages: Village[]
  initial: { q?: string; status?: string; urgency?: string; village?: string }
}) {
  const [status, setStatus] = useState(initial.status ?? 'ALL')
  const [urgency, setUrgency] = useState(initial.urgency ?? 'ALL')
  const [village, setVillage] = useState(initial.village ?? '')

  return (
    <Form
      action="/applications"
      className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
      role="search"
    >
      <div className="flex flex-col gap-1 text-sm font-medium lg:col-span-2">
        <label htmlFor="filter-q">
          <Bi ta="தேடல்" en="Name or ref no." inline />
        </label>
        <Input id="filter-q" name="q" defaultValue={initial.q} placeholder="எ.கா. முருகன் / REV103" />
      </div>
      <div className="flex flex-col gap-1 text-sm font-medium">
        <span id="filter-status-label">
          <Bi ta="நிலை" en="Status" inline />
        </span>
        <Select name="status" value={status} onValueChange={setStatus}>
          <SelectTrigger aria-labelledby="filter-status-label" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">அனைத்தும் · All</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s].ta} · {STATUS_LABELS[s].en}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1 text-sm font-medium">
        <span id="filter-urgency-label">
          <Bi ta="அவசரம்" en="Urgency" inline />
        </span>
        <Select name="urgency" value={urgency} onValueChange={setUrgency}>
          <SelectTrigger aria-labelledby="filter-urgency-label" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">அனைத்தும் · All</SelectItem>
            {URGENCIES.map((u) => (
              <SelectItem key={u.value} value={u.value}>
                {u.ta} · {u.en}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1 text-sm font-medium">
        <span id="filter-village-label">
          <Bi ta="கிராமம்" en="Village" inline />
        </span>
        <VillageCombobox villages={villages} value={village} onChange={setVillage} />
        {village && <input type="hidden" name="village" value={village} />}
      </div>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
        <Button type="submit">
          <Search size={18} aria-hidden /> வடிகட்டு · Filter
        </Button>
        <Link href="/applications" className={buttonStyles.secondary}>
          அழி · Clear
        </Link>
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
          aria-labelledby="filter-village-label filter-village-value"
          className="w-full justify-between border-input px-3 text-left font-normal"
        >
          <span id="filter-village-value" className="truncate">
            {selected ? `${selected.village} · ${selected.villageEn}` : 'அனைத்தும் · All'}
          </span>
          <ChevronsUpDown className="text-muted" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder="கிராமம் தேடு · Search village" />
          <CommandList>
            <CommandEmpty>கிராமம் இல்லை · No village found</CommandEmpty>
            <CommandGroup>
              {[{ village: 'அனைத்தும்', villageEn: '' }, ...villages].map((v) => (
                <CommandItem
                  key={v.villageEn || 'all'}
                  value={v.villageEn ? `${v.village} ${v.villageEn}` : 'அனைத்தும் All'}
                  onSelect={() => {
                    onChange(v.villageEn)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn('text-brand-700', value === v.villageEn ? 'opacity-100' : 'opacity-0')}
                    aria-hidden
                  />
                  {v.villageEn ? (
                    <span>
                      <span lang="ta">{v.village}</span> · {v.villageEn}
                    </span>
                  ) : (
                    'அனைத்தும் · All'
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
