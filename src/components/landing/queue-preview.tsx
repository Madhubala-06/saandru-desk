import { FileWarning, Search, UserX } from 'lucide-react'
import { personName } from '@/lib/data-en'
import { formatRupees } from '@/lib/format'
import { translator, type Lang } from '@/lib/i18n'
import { INCOME_TYPE_LABELS, ROLE_LABELS, STATUS_LABELS } from '@/lib/labels'
import { SLA_DAYS, type Urgency } from '@/lib/sla'
import type { IncomeType } from '@/lib/documents'
import { cn } from '@/lib/utils'
import { SLA_TEXT_TONE, SlaSegments, slaText } from '../status'

type Row = {
  ta: string
  en: string
  village: { ta: string; en: string }
  type: IncomeType
  income: number
  days: number
  urgency: Urgency
  missing?: number
  name?: boolean
}

// The clerk's six files in the demo seed (prisma/seed.ts), in the order the app lists them.
const ROWS: Row[] = [
  {
    ta: 'சரவணன் க.',
    en: 'Saravanan K',
    village: { ta: 'முன்னீர்பள்ளம்', en: 'Munneerpallam' },
    type: 'DAILY_WAGE',
    income: 60000,
    days: -1,
    urgency: 'overdue',
  },
  {
    ta: 'செல்வராஜ் பெ.',
    en: 'Selvaraj P',
    village: { ta: 'சீவலப்பேரி', en: 'Seevalaperi' },
    type: 'FARMER',
    income: 72000,
    days: 2,
    urgency: 'soon',
    missing: 1,
  },
  {
    ta: 'பொன்னம்மாள் ம.',
    en: 'Ponnammal M',
    village: { ta: 'கீழநத்தம்', en: 'Keelanatham' },
    type: 'SELF_EMPLOYED',
    income: 84000,
    days: 6,
    urgency: 'ok',
    name: true,
  },
  {
    ta: 'முத்துலட்சுமி சு.',
    en: 'Muthulakshmi S',
    village: { ta: 'ரெட்டியார்பட்டி', en: 'Reddiarpatti' },
    type: 'SALARIED',
    income: 108000,
    days: 11,
    urgency: 'ok',
  },
  {
    ta: 'ரமேஷ் கண்ணன்',
    en: 'Ramesh Kannan',
    village: { ta: 'தருவை', en: 'Tharuvai' },
    type: 'SALARIED',
    income: 132000,
    days: 0,
    urgency: 'paused',
    missing: 1,
  },
  {
    ta: 'ஜெயந்தி ரா.',
    en: 'Jayanthi R',
    village: { ta: 'சீவலப்பேரி', en: 'Seevalaperi' },
    type: 'FARMER',
    income: 66000,
    days: 0,
    urgency: 'paused',
  },
]

const COLS = 'md:grid-cols-[minmax(0,2.1fr)_minmax(0,1.2fr)_minmax(0,1.1fr)_5.5rem_minmax(0,1.3fr)_11rem]'

// A static picture of the real queue, built from the app's own labels, status colours and the
// 15-day meter (no screenshot, no client JavaScript). Hidden from screen readers; the caption
// under it says what it shows.
export function QueuePreview({ lang }: { lang: Lang }) {
  const { t, tn } = translator(lang)
  const views = [
    { label: t('view.all'), n: 6, tone: 'text-muted', current: true },
    { label: t('view.overdue'), n: 1, tone: 'text-red-700' },
    { label: t('view.soon'), n: 1, tone: 'text-amber-700' },
    { label: t('view.returned'), n: 2, tone: 'text-muted' },
  ]
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-lg border border-line bg-white text-left text-ink shadow-[0_1px_2px_rgba(24,24,27,0.04),0_12px_32px_-16px_rgba(24,24,27,0.18)] select-none"
    >
      <div className="flex">
        {/* Sidebar, as in the app (wide screens only) */}
        <div className="hidden w-52 shrink-0 flex-col border-r border-line bg-surface lg:flex">
          <div className="flex h-12 items-center gap-1.5 px-4">
            <span className="font-heading text-[15px] font-semibold" lang="ta">
              சான்று
            </span>
            <span className="font-mono text-[9px] text-muted">REV-103</span>
          </div>
          <div className="px-2.5">
            <div className="flex h-8 items-center gap-2 rounded-md border border-line bg-white px-2 text-[12px] text-muted">
              <Search size={12} />
              {t('nav.search')}
              <span className="ml-auto font-mono text-[10px]">⌘K</span>
            </div>
          </div>
          <div className="mt-3 px-2.5">
            <div className="flex h-8 items-center justify-between rounded-md bg-brand-50 px-2 text-[13px] font-medium text-brand-800">
              {t('nav.queue')}
              <span className="text-[11px] tabular-nums">6</span>
            </div>
          </div>
          <div className="mt-auto border-t border-line px-4 py-3 text-[12px] leading-snug">
            <div className="font-medium" lang={lang}>
              {lang === 'ta' ? 'க. செல்வி' : 'K. Selvi'}
            </div>
            <div className="text-muted">{ROLE_LABELS.CLERK[lang]}</div>
          </div>
        </div>

        <div className="min-w-0 flex-1 px-4 pt-4 pb-2 sm:px-6 sm:pt-5">
          <div className="text-[17px] font-semibold">{t('queue.title')}</div>
          <div className="mt-0.5 text-[13px] text-muted">
            {t('queue.step', { n: 1, status: STATUS_LABELS.DOC_CHECK[lang] })}
          </div>
          <div className="mt-4 flex shadow-[inset_0_-1px_0_var(--color-line)]">
            {views.map((v) => (
              <span
                key={v.label}
                className={cn(
                  'relative flex h-9 shrink-0 items-center gap-1.5 px-2 text-[13px] whitespace-nowrap sm:px-2.5',
                  v.current
                    ? 'font-medium text-ink after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-ink'
                    : 'text-muted',
                  // On phones the fourth view does not fit; the app scrolls it.
                  v.label === t('view.returned') && 'hidden sm:flex',
                )}
              >
                {v.label}
                <span className={cn('text-xs tabular-nums', v.tone)}>{v.n}</span>
              </span>
            ))}
          </div>

          <div
            className={cn(
              'hidden items-center gap-4 border-b border-line px-2 py-2 text-xs font-medium text-muted md:grid',
              COLS,
            )}
          >
            <span>{t('col.applicant')}</span>
            <span>{t('col.village')}</span>
            <span>{t('col.incomeType')}</span>
            <span className="text-right">{t('col.income')}</span>
            <span>{t('col.issues')}</span>
            <span>{t('col.sla')}</span>
          </div>
          <ul className="divide-y divide-line">
            {ROWS.map((r) => {
              const n = personName(r.ta, r.en, lang)
              const used = r.urgency === 'paused' ? 0 : Math.min(SLA_DAYS, Math.max(0, SLA_DAYS - r.days))
              const sla = slaText(r.urgency, r.days, lang)
              const issues = (r.missing || r.name) && (
                <span className="flex flex-col gap-0.5 text-[13px] text-amber-800">
                  {!!r.missing && (
                    <span className="inline-flex items-start gap-1">
                      <FileWarning size={13} className="mt-[3px] shrink-0" />
                      {tn('issue.missing', r.missing)}
                    </span>
                  )}
                  {r.name && (
                    <span className="inline-flex items-start gap-1">
                      <UserX size={13} className="mt-[3px] shrink-0" />
                      {t('issue.name')}
                    </span>
                  )}
                </span>
              )
              const name = (
                <span className="min-w-0 truncate">
                  <span className="font-medium" lang={n.primaryLang}>
                    {n.primary}
                  </span>{' '}
                  {n.secondary && <span className="text-[13px] text-muted">{n.secondary}</span>}
                </span>
              )
              return (
                <li key={r.en} className="px-2 py-2.5">
                  <div className="flex flex-col gap-0.5 md:hidden">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      {name}
                      <span className={cn('shrink-0 text-[13px] whitespace-nowrap', SLA_TEXT_TONE[r.urgency])}>
                        {sla}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted">
                      <span>{r.village[lang]}</span>
                      <span>· {INCOME_TYPE_LABELS[r.type][lang]}</span>
                      <span className="whitespace-nowrap tabular-nums">· {formatRupees(r.income)}</span>
                      {issues && <span className="basis-full">{issues}</span>}
                    </div>
                  </div>
                  <div className={cn('hidden items-center gap-4 text-sm md:grid', COLS)}>
                    {name}
                    <span className="min-w-0 truncate">{r.village[lang]}</span>
                    <span className="min-w-0 truncate text-muted">{INCOME_TYPE_LABELS[r.type][lang]}</span>
                    <span className="text-right tabular-nums">{formatRupees(r.income)}</span>
                    <span className="min-w-0">{issues}</span>
                    <span className="inline-flex items-center gap-2 text-[13px] whitespace-nowrap">
                      <SlaSegments urgency={r.urgency} used={used} />
                      <span className={SLA_TEXT_TONE[r.urgency]}>{sla}</span>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}
