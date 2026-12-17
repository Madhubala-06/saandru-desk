import { Suspense } from 'react'
import Link from 'next/link'
import { AlertTriangle, CheckCircle2, Clock, Inbox, Undo2 } from 'lucide-react'
import clsx from 'clsx'
import { ApplicationList } from '@/components/application-list'
import { DoneToast } from '@/components/done-toast'
import { StatCount } from '@/components/stat-count'
import { QueueSkeleton } from '@/components/skeletons'
import { Alert, Bi, Card } from '@/components/ui'
import { requireUser } from '@/lib/auth'
import { ACTION_LABELS, ROLE_LABELS, STATUS_LABELS } from '@/lib/labels'
import { getQueue } from '@/lib/queries'
import { STEPS, type Action } from '@/lib/workflow'

export default function DashboardPage({ searchParams }: PageProps<'/'>) {
  return (
    <Suspense fallback={<QueueSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  )
}

async function Dashboard({ searchParams }: { searchParams: PageProps<'/'>['searchParams'] }) {
  const user = await requireUser()
  const sp = await searchParams
  const { active, returned, counts } = await getQueue(user.role)
  const step = STEPS.find((s) => s.role === user.role)!
  const done = typeof sp.done === 'string' && sp.done in ACTION_LABELS ? (sp.done as Action) : null

  return (
    <div className="flex flex-col gap-6">
      {done && (
        <>
          <DoneToast
            ta={ACTION_LABELS[done].ta}
            en={ACTION_LABELS[done].en}
            refNo={String(sp.ref ?? '')}
            id={typeof sp.id === 'string' ? sp.id : undefined}
          />
          <noscript>
            <Alert tone="green" icon={<CheckCircle2 size={18} aria-hidden />}>
              <span className="font-semibold" lang="ta">
                {ACTION_LABELS[done].ta}
              </span>{' '}
              · {ACTION_LABELS[done].en} · <span className="font-mono">{String(sp.ref ?? '')}</span>
              {typeof sp.id === 'string' && (
                <>
                  {' '}
                  ·{' '}
                  <Link href={`/applications/${sp.id}`} className="font-semibold underline">
                    வரலாற்றைப் பார்க்க (view history)
                  </Link>
                </>
              )}
            </Alert>
          </noscript>
        </>
      )}

      <div>
        <p className="text-sm text-muted">
          <span lang="ta">வணக்கம், {user.name}</span> · {ROLE_LABELS[user.role].en}
        </p>
        <h1 className="mt-1 text-2xl font-bold">
          <Bi
            ta={`படி ${step.step}: ${STATUS_LABELS[step.status].ta}`}
            en={`Step ${step.step}: ${STATUS_LABELS[step.status].en}. Most urgent first.`}
          />
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={<Inbox size={20} />} value={counts.queue} ta="என் பணிகள்" en="In my queue" tone="brand" />
        <Stat
          icon={<AlertTriangle size={20} />}
          value={counts.overdue}
          ta="காலக்கெடு தாண்டியவை"
          en="Overdue (15 days)"
          tone="red"
        />
        <Stat icon={<Clock size={20} />} value={counts.soon} ta="3 நாளுக்குள்" en="Due in 3 days" tone="amber" />
        <Stat
          icon={<Undo2 size={20} />}
          value={counts.returned}
          ta="திருப்பி அனுப்பியவை"
          en="Returned, awaiting docs"
          tone="slate"
        />
      </div>

      <section aria-labelledby="queue-h">
        <h2 id="queue-h" className="mb-3 text-lg font-semibold">
          <Bi ta="இப்போது கவனிக்க வேண்டியவை" en="Needs attention now: sorted by days left" inline />
        </h2>
        {active.length ? (
          <ApplicationList items={active} />
        ) : (
          <EmptyState ta="உங்கள் பணிப்பட்டியலில் எதுவும் இல்லை" en="Nothing waiting for you. Good work." />
        )}
      </section>

      {user.role === 'CLERK' && (
        <section aria-labelledby="returned-h">
          <h2 id="returned-h" className="mb-1 text-lg font-semibold">
            <Bi ta="ஆவணங்களுக்காகக் காத்திருப்பவை" en="Returned: waiting for the citizen's documents" inline />
          </h2>
          <p className="mb-3 text-sm text-muted">
            ஆவணங்கள் வந்ததும் திறந்து &quot;ஆவணங்கள் பெறப்பட்டன&quot; என்பதை அழுத்தவும் · Open and mark documents received to
            restart.
          </p>
          {returned.length ? (
            <ApplicationList items={returned} />
          ) : (
            <EmptyState ta="காத்திருக்கும் விண்ணப்பங்கள் இல்லை" en="No returned applications" />
          )}
        </section>
      )}
    </div>
  )
}

function Stat({
  icon,
  value,
  ta,
  en,
  tone,
}: {
  icon: React.ReactNode
  value: number
  ta: string
  en: string
  tone: 'brand' | 'red' | 'amber' | 'slate'
}) {
  const color = {
    brand: 'text-brand-700 bg-brand-50',
    red: 'text-red-700 bg-red-50',
    amber: 'text-amber-800 bg-amber-50',
    slate: 'text-slate-700 bg-slate-100',
  }[tone]
  return (
    <Card className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
      <div className="flex items-center gap-2 sm:contents">
        <span
          className={clsx('flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-10', color)}
          aria-hidden
        >
          {icon}
        </span>
        <div className="text-2xl leading-none font-bold sm:hidden">
          <StatCount value={value} />
        </div>
      </div>
      <div className="min-w-0">
        <div className="hidden text-2xl leading-none font-bold sm:block">
          <StatCount value={value} />
        </div>
        <div className="text-sm leading-tight font-medium sm:mt-1" lang="ta">
          {ta}
        </div>
        <div className="text-[11px] leading-tight text-muted">{en}</div>
      </div>
    </Card>
  )
}

function EmptyState({ ta, en }: { ta: string; en: string }) {
  return (
    <Card className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <CheckCircle2 size={28} className="text-green-700" aria-hidden />
      <p className="font-medium" lang="ta">
        {ta}
      </p>
      <p className="text-sm text-muted">{en}</p>
    </Card>
  )
}
