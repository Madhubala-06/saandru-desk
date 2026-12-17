import Link from 'next/link'
import { ChevronRight, FileWarning, UserX } from 'lucide-react'
import clsx from 'clsx'
import { formatRupees } from '@/lib/format'
import { INCOME_TYPE_LABELS } from '@/lib/labels'
import type { QueueItem } from '@/lib/queries'
import { StatusBadge, UrgencyBadge } from './badges'
import { Badge } from './ui'

const stripe: Record<string, string> = {
  overdue: 'bg-red-600',
  soon: 'bg-amber-500',
  ok: 'bg-green-600',
  paused: 'bg-slate-400',
  closed: 'bg-gray-300',
}

export function ApplicationList({ items, showStatus = false }: { items: QueueItem[]; showStatus?: boolean }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((a) => (
        <li key={a.id}>
          <Link
            href={`/applications/${a.id}`}
            className="group relative flex items-stretch overflow-hidden rounded-xl border border-line bg-white hover:border-brand-500 hover:shadow-sm"
          >
            <span className={clsx('w-1.5 shrink-0', stripe[a.urgency])} aria-hidden />
            <div className="flex min-w-0 flex-1 flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-base font-semibold" lang="ta">
                    {a.applicantNameTa}
                  </span>
                  <span className="text-xs text-muted">{a.applicantName}</span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted">
                  <span lang="ta">{a.village}</span>
                  <span lang="ta">{INCOME_TYPE_LABELS[a.incomeType].ta}</span>
                  <span>{formatRupees(a.declaredIncome)}</span>
                  <span className="font-mono text-xs">{a.refNo}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                {showStatus && <StatusBadge status={a.status} />}
                {a.missingDocs > 0 && a.status !== 'APPROVED' && a.status !== 'REJECTED' && (
                  <Badge tone="amber">
                    <FileWarning size={14} aria-hidden /> {a.missingDocs} ஆவணம் இல்லை
                  </Badge>
                )}
                {a.nameWorst === 'mismatch' && a.status !== 'APPROVED' && a.status !== 'REJECTED' && (
                  <Badge tone="amber">
                    <UserX size={14} aria-hidden /> பெயர் பொருந்தவில்லை
                  </Badge>
                )}
                <UrgencyBadge urgency={a.urgency} days={a.daysLeft} />
              </div>
            </div>
            <span className="flex items-center pr-3 text-gray-400 group-hover:text-brand-700" aria-hidden>
              <ChevronRight size={20} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
