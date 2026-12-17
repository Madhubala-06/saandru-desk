import { AlertTriangle, CheckCircle2, Clock, PauseCircle, XCircle } from 'lucide-react'
import { daysLeftLabel } from '@/lib/format'
import { STATUS_LABELS } from '@/lib/labels'
import type { Urgency } from '@/lib/sla'
import type { Status } from '@/lib/workflow'
import { Badge } from './ui'

export function UrgencyBadge({ urgency, days }: { urgency: Urgency; days: number }) {
  if (urgency === 'closed') return null
  if (urgency === 'paused')
    return (
      <Badge tone="slate">
        <PauseCircle size={14} aria-hidden /> ஆவணம் காத்திருப்பு
      </Badge>
    )
  const label = daysLeftLabel(days)
  const tone = urgency === 'overdue' ? 'red' : urgency === 'soon' ? 'amber' : 'green'
  const Icon = urgency === 'overdue' ? AlertTriangle : Clock
  return (
    <Badge tone={tone}>
      <Icon size={14} aria-hidden />
      <span lang="ta">{label.ta}</span>
      <span className="sr-only"> ({label.en})</span>
    </Badge>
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
