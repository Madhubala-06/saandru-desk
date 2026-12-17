import { translator, type Lang } from '@/lib/i18n'
import { STATUS_LABELS } from '@/lib/labels'
import { SLA_DAYS, type Urgency } from '@/lib/sla'
import { cn } from '@/lib/utils'
import type { Status } from '@/lib/workflow'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

const DOT: Record<Status, string> = {
  DOC_CHECK: 'bg-zinc-400',
  FIELD_VERIFICATION: 'bg-zinc-400',
  RI_REVIEW: 'bg-zinc-400',
  TAHSILDAR_DECISION: 'bg-zinc-400',
  RETURNED: 'bg-amber-500',
  APPROVED: 'bg-green-600',
  REJECTED: 'bg-red-600',
}

// Status as a small coloured dot and plain text (no pill).
export function StatusDot({ status, lang, className }: { status: Status; lang: Lang; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5', className)}>
      <span className={cn('size-1.5 shrink-0 rounded-full', DOT[status])} aria-hidden />
      <span className="truncate">{STATUS_LABELS[status][lang]}</span>
    </span>
  )
}

export function slaText(urgency: Urgency, days: number, lang: Lang) {
  const { t, tn } = translator(lang)
  if (urgency === 'closed') return t('sla.closed')
  if (urgency === 'paused') return t('sla.paused')
  if (days < 0) return tn('sla.overdue', Math.abs(days))
  if (days === 0) return t('sla.today')
  return tn('sla.left', days)
}

const TEXT_TONE: Record<Urgency, string> = {
  overdue: 'font-medium text-red-700',
  soon: 'font-medium text-amber-700',
  ok: 'text-muted',
  paused: 'text-muted',
  closed: 'text-muted',
}

const FILL: Record<Urgency, string> = {
  overdue: 'bg-red-600',
  soon: 'bg-amber-500',
  ok: 'bg-zinc-400',
  paused: 'bg-zinc-300',
  closed: 'bg-zinc-300',
}

// The 15-day limit as 15 thin segments (one per day used) plus "2 days left" text. Colour only
// appears when the file is urgent. `focusable` lets keyboard users open the explanation.
export function SlaMeter({
  urgency,
  days,
  lang,
  focusable = false,
  className,
}: {
  urgency: Urgency
  days: number
  lang: Lang
  focusable?: boolean
  className?: string
}) {
  const { t } = translator(lang)
  const text = slaText(urgency, days, lang)
  if (urgency === 'closed') return <span className={cn('text-[13px] text-muted', className)}>{text}</span>
  const used = urgency === 'paused' ? 0 : Math.min(SLA_DAYS, Math.max(0, SLA_DAYS - days))
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn('inline-flex items-center gap-2 text-[13px] whitespace-nowrap', className)}
          tabIndex={focusable ? 0 : undefined}
        >
          <SlaSegments urgency={urgency} used={used} />
          <span className={TEXT_TONE[urgency]}>{text}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{t(`sla.help.${urgency}`)}</TooltipContent>
    </Tooltip>
  )
}

// The 15 thin segments on their own (no text, no tooltip). Also used by the landing page preview.
export function SlaSegments({ urgency, used }: { urgency: Urgency; used: number }) {
  return (
    <span className="flex gap-px" aria-hidden>
      {Array.from({ length: SLA_DAYS }, (_, i) => (
        <span key={i} className={cn('h-2 w-[3px] rounded-[1px]', i < used ? FILL[urgency] : 'bg-zinc-200')} />
      ))}
    </span>
  )
}

export const SLA_TEXT_TONE = TEXT_TONE
