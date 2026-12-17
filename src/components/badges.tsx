import { AlertTriangle, CheckCircle2, Clock, PauseCircle, XCircle } from 'lucide-react'
import { daysLeftLabel } from '@/lib/format'
import { STATUS_LABELS } from '@/lib/labels'
import type { Urgency } from '@/lib/sla'
import type { Status } from '@/lib/workflow'
import { Badge } from './ui'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

// Explains the 15-day service limit on hover / keyboard focus.
const URGENCY_HELP: Record<'overdue' | 'soon' | 'ok' | 'paused', { ta: string; en: string }> = {
  overdue: { ta: '15 நாள் காலக்கெடு தாண்டிவிட்டது', en: 'Past the 15-day limit for a decision. Act first.' },
  soon: {
    ta: '15 நாள் காலக்கெடு நெருங்குகிறது',
    en: 'A decision is due within 15 days of applying. 3 days or less left.',
  },
  ok: { ta: 'விண்ணப்பித்த 15 நாளுக்குள் முடிவு வேண்டும்', en: 'A decision is due within 15 days of applying.' },
  paused: {
    ta: 'ஆவணங்கள் வரும் வரை காலக்கெடு நிறுத்தம்',
    en: 'Clock paused until the citizen brings documents. It restarts at 15 days.',
  },
}

// `focusable` lets keyboard users open the tooltip. Leave it off inside links (list rows).
export function UrgencyBadge({
  urgency,
  days,
  focusable = false,
}: {
  urgency: Urgency
  days: number
  focusable?: boolean
}) {
  if (urgency === 'closed') return null
  const help = URGENCY_HELP[urgency]
  let badge
  if (urgency === 'paused')
    badge = (
      <Badge tone="slate" tabIndex={focusable ? 0 : undefined}>
        <PauseCircle size={14} aria-hidden /> ஆவணம் காத்திருப்பு
      </Badge>
    )
  else {
    const label = daysLeftLabel(days)
    const tone = urgency === 'overdue' ? 'red' : urgency === 'soon' ? 'amber' : 'green'
    const Icon = urgency === 'overdue' ? AlertTriangle : Clock
    badge = (
      <Badge tone={tone} tabIndex={focusable ? 0 : undefined}>
        <Icon size={14} aria-hidden />
        <span lang="ta">{label.ta}</span>
        <span className="sr-only"> ({label.en})</span>
      </Badge>
    )
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{badge}</TooltipTrigger>
      <TooltipContent className="max-w-64 text-sm">
        <p lang="ta">{help.ta}</p>
        <p className="text-xs opacity-80">{help.en}</p>
      </TooltipContent>
    </Tooltip>
  )
}

export function StatusBadge({ status }: { status: Status }) {
  const l = STATUS_LABELS[status]
  if (status === 'APPROVED')
    return (
      <Badge tone="green">
        <CheckCircle2 size={14} aria-hidden /> {l.ta}
      </Badge>
    )
  if (status === 'REJECTED')
    return (
      <Badge tone="red">
        <XCircle size={14} aria-hidden /> {l.ta}
      </Badge>
    )
  if (status === 'RETURNED') return <Badge tone="slate">{l.ta}</Badge>
  return <Badge tone="brand">{l.ta}</Badge>
}
