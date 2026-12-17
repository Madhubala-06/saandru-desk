import type { CSSProperties } from 'react'
import Link from 'next/link'
import { FileWarning, UserX } from 'lucide-react'
import { personName, villageName } from '@/lib/data-en'
import { formatRupees } from '@/lib/format'
import { translator, type Lang } from '@/lib/i18n'
import { INCOME_TYPE_LABELS } from '@/lib/labels'
import type { QueueItem } from '@/lib/queries'
import { cn } from '@/lib/utils'
import { ListKeyNav } from './list-key-nav'
import { SlaMeter, slaText, StatusDot } from './status'

// Dense list with hairline dividers. Desktop: one line per file in columns. Phones: two lines.
// Each row is a single link, so the whole row is clickable and focusable (j / k to move).
export function ApplicationList({
  items,
  lang,
  showStatus = false,
  topBorder = true,
}: {
  items: QueueItem[]
  lang: Lang
  showStatus?: boolean
  topBorder?: boolean
}) {
  const { t } = translator(lang)
  const cols = showStatus
    ? 'md:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_7.5rem_minmax(0,1.4fr)_minmax(0,1.2fr)_10.5rem]'
    : 'md:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_7.5rem_minmax(0,1.4fr)_10.5rem]'
  return (
    <ListKeyNav className={cn('border-b border-line', topBorder && 'border-t')}>
      <div
        className={cn(
          'hidden items-center gap-4 border-b border-line px-3 py-2 text-xs font-medium text-muted md:grid',
          cols,
        )}
        aria-hidden
      >
        <span>{t('col.applicant')}</span>
        <span>{t('col.village')}</span>
        <span>{t('col.incomeType')}</span>
        <span className="text-right">{t('col.income')}</span>
        <span>{t('col.issues')}</span>
        {showStatus && <span>{t('col.status')}</span>}
        <span>{t('col.sla')}</span>
      </div>
      <ul className="divide-y divide-line">
        {items.map((a, index) => {
          const open = a.status !== 'APPROVED' && a.status !== 'REJECTED'
          const issues = open ? <Issues item={a} lang={lang} /> : null
          return (
            <li key={a.id} className="row-in" style={{ '--i': Math.min(index, 12) } as CSSProperties}>
              <Link
                href={`/applications/${a.id}`}
                data-row
                title={a.refNo}
                className="row-spot block px-3 py-2.5 outline-offset-[-2px] hover:bg-zinc-50 focus-visible:bg-zinc-50"
              >
                {/* Phones: two lines */}
                <div className="flex flex-col gap-0.5 md:hidden">
                  <div className="flex items-baseline justify-between gap-3">
                    <Name item={a} lang={lang} />
                    <MobileSla item={a} lang={lang} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted">
                    <span lang={lang}>{villageName(a, lang)}</span>
                    <span>· {INCOME_TYPE_LABELS[a.incomeType][lang]}</span>
                    <span className="whitespace-nowrap tabular-nums">· {formatRupees(a.declaredIncome)}</span>
                    {showStatus && <StatusDot status={a.status} lang={lang} className="ml-1" />}
                    {issues && <span className="basis-full">{issues}</span>}
                  </div>
                </div>
                {/* Desktop: columns */}
                <div className={cn('hidden items-center gap-4 text-sm md:grid', cols)}>
                  <Name item={a} lang={lang} />
                  <span className="min-w-0 truncate" lang={lang}>
                    {villageName(a, lang)}
                  </span>
                  <span className="min-w-0 truncate text-muted">{INCOME_TYPE_LABELS[a.incomeType][lang]}</span>
                  <span className="text-right tabular-nums">{formatRupees(a.declaredIncome)}</span>
                  <span className="min-w-0">{issues}</span>
                  {showStatus && <StatusDot status={a.status} lang={lang} className="text-[13px]" />}
                  <SlaMeter urgency={a.urgency} days={a.daysLeft} lang={lang} />
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </ListKeyNav>
  )
}

// Applicant name in the chosen language first, the other spelling muted after it.
function Name({ item, lang }: { item: QueueItem; lang: Lang }) {
  const n = personName(item.applicantNameTa, item.applicantName, lang)
  return (
    <span className="min-w-0 truncate">
      <span className="font-medium" lang={n.primaryLang}>
        {n.primary}
      </span>{' '}
      {n.secondary && (
        <span className="text-[13px] text-muted" lang={n.primaryLang === 'ta' ? 'en' : 'ta'}>
          {n.secondary}
        </span>
      )}
    </span>
  )
}

function Issues({ item, lang }: { item: QueueItem; lang: Lang }) {
  const { t, tn } = translator(lang)
  const parts = []
  if (item.missingDocs > 0)
    parts.push(
      <span key="d" className="inline-flex items-start gap-1">
        <FileWarning size={13} className="mt-[3px] shrink-0" aria-hidden />
        {tn('issue.missing', item.missingDocs)}
      </span>,
    )
  if (item.nameWorst === 'mismatch')
    parts.push(
      <span key="n" className="inline-flex items-start gap-1">
        <UserX size={13} className="mt-[3px] shrink-0" aria-hidden />
        {t('issue.name')}
      </span>,
    )
  if (!parts.length) return null
  return <span className="flex flex-col gap-0.5 text-[13px] text-amber-800">{parts}</span>
}

function MobileSla({ item, lang }: { item: QueueItem; lang: Lang }) {
  const tone =
    item.urgency === 'overdue'
      ? 'font-medium text-red-700'
      : item.urgency === 'soon'
        ? 'font-medium text-amber-700'
        : 'text-muted'
  return (
    <span className={cn('shrink-0 text-[13px] whitespace-nowrap', tone)}>
      {slaText(item.urgency, item.daysLeft, lang)}
    </span>
  )
}
