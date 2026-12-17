import { Suspense } from 'react'
import Link from 'next/link'
import { ApplicationList } from '@/components/application-list'
import { DoneToast } from '@/components/done-toast'
import Counter from '@/components/react-bits/counter'
import { QueueSkeleton } from '@/components/skeletons'
import { withUserRole } from '@/lib/auth'
import { translator, type MessageKey } from '@/lib/i18n'
import { ACTION_LABELS, STATUS_LABELS } from '@/lib/labels'
import { getLang } from '@/lib/lang'
import { getQueue, type QueueItem } from '@/lib/queries'
import { cn } from '@/lib/utils'
import { STEPS, type Action } from '@/lib/workflow'

export default function DashboardPage({ searchParams }: PageProps<'/'>) {
  return (
    <Suspense fallback={<QueueSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  )
}

const VIEWS = ['all', 'overdue', 'soon', 'returned'] as const
type View = (typeof VIEWS)[number]

// The ?view= filter runs on the server: the page is rendered with only the matching files.
function filterView(view: View, active: QueueItem[], returned: QueueItem[]) {
  switch (view) {
    case 'overdue':
      return active.filter((i) => i.urgency === 'overdue')
    case 'soon':
      return active.filter((i) => i.urgency === 'soon')
    case 'returned':
      return returned
    default:
      return [...active, ...returned]
  }
}

async function Dashboard({ searchParams }: { searchParams: PageProps<'/'>['searchParams'] }) {
  const [[user, { active, returned, counts: c }], lang, sp] = await Promise.all([
    withUserRole(getQueue),
    getLang(),
    searchParams,
  ])
  const { t } = translator(lang)
  const step = STEPS.find((s) => s.role === user.role)!
  const done = typeof sp.done === 'string' && sp.done in ACTION_LABELS ? (sp.done as Action) : null
  // Returned files wait in the clerk's queue only; other roles do not get that view.
  const views = VIEWS.filter((v) => v !== 'returned' || user.role === 'CLERK')
  const requested = typeof sp.view === 'string' ? (sp.view as View) : 'all'
  const view: View = views.includes(requested) ? requested : 'all'
  const counts: Record<View, number> = {
    all: active.length + returned.length,
    overdue: c.overdue,
    soon: c.soon,
    returned: returned.length,
  }
  const items = filterView(view, active, returned)
  const refNo = String(sp.ref ?? '')
  const id = typeof sp.id === 'string' ? sp.id : undefined

  return (
    <div className="flex flex-col gap-5">
      {done && (
        <>
          <DoneToast title={ACTION_LABELS[done][lang]} refNo={refNo} id={id} linkLabel={t('toast.viewHistory')} />
          <noscript>
            <p role="status" className="border-l-2 border-green-600 py-1 pl-3 text-sm">
              {ACTION_LABELS[done][lang]} · <span className="font-mono text-[13px]">{refNo}</span>
              {id && (
                <>
                  {' '}
                  ·{' '}
                  <Link href={`/applications/${id}`} className="underline">
                    {t('toast.viewHistory')}
                  </Link>
                </>
              )}
            </p>
          </noscript>
        </>
      )}

      <header>
        <h1 className="text-xl font-semibold">{t('queue.title')}</h1>
        <p className="mt-0.5 text-sm text-muted">
          {t('queue.step', { n: step.step, status: STATUS_LABELS[step.status][lang] })}
        </p>
      </header>

      <div>
        <nav
          aria-label={t('queue.views')}
          className="-mx-4 flex overflow-x-auto px-2 shadow-[inset_0_-1px_0_var(--color-line)] [scrollbar-width:none] sm:mx-0 sm:gap-1 sm:px-0"
        >
          {views.map((v) => {
            const current = v === view
            const urgent = (v === 'overdue' && counts.overdue > 0) || (v === 'soon' && counts.soon > 0)
            return (
              <Link
                key={v}
                href={v === 'all' ? '/' : `/?view=${v}`}
                aria-current={current ? 'page' : undefined}
                scroll={false}
                className={cn(
                  'relative flex min-h-11 shrink-0 items-center gap-1.5 px-2 text-sm whitespace-nowrap sm:min-h-9 sm:px-2.5',
                  'after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 sm:after:inset-x-2.5',
                  current ? 'font-medium text-ink after:bg-ink' : 'text-muted hover:text-ink',
                )}
              >
                {t(`view.${v}` as MessageKey)}
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    urgent ? (v === 'overdue' ? 'text-red-700' : 'text-amber-700') : 'text-muted',
                  )}
                >
                  <span className="sr-only">{counts[v]}</span>
                  <span aria-hidden>
                    <Counter value={counts[v]} fontSize={12} fontWeight={500} textColor="currentColor" tabular />
                  </span>
                </span>
              </Link>
            )
          })}
        </nav>
        {view === 'returned' && (
          <p className="border-b border-line px-3 py-2 text-[13px] text-muted">{t('queue.returnedHint')}</p>
        )}
        {items.length ? (
          <>
            <ApplicationList items={items} lang={lang} topBorder={false} />
            <p className="mt-2 hidden text-xs text-muted md:block">{t('queue.keys')}</p>
          </>
        ) : (
          <p className="border-b border-line py-12 text-center text-sm text-muted">
            {view === 'all' ? t('queue.emptyAll') : t('queue.empty')}
          </p>
        )}
      </div>
    </div>
  )
}
