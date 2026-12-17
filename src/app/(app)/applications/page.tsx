import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { ApplicationFilters } from '@/components/application-filters'
import { ApplicationList } from '@/components/application-list'
import { AllApplicationsSkeleton } from '@/components/skeletons'
import { requireUser } from '@/lib/auth'
import { translator } from '@/lib/i18n'
import { getLang } from '@/lib/lang'
import { getAllApplications, getInsights } from '@/lib/queries'

export default function AllApplicationsPage({ searchParams }: PageProps<'/applications'>) {
  return (
    <Suspense fallback={<AllApplicationsSkeleton />}>
      <AllApplications searchParams={searchParams} />
    </Suspense>
  )
}

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined)

async function AllApplications({ searchParams }: { searchParams: PageProps<'/applications'>['searchParams'] }) {
  const [user, lang] = await Promise.all([requireUser(), getLang()])
  if (user.role !== 'TAHSILDAR') redirect('/')
  const { t, tn } = translator(lang)
  const sp = await searchParams
  const filters = { status: one(sp.status), urgency: one(sp.urgency), q: one(sp.q), village: one(sp.village) }
  const [{ items, villages }, insights] = await Promise.all([getAllApplications(filters), getInsights()])

  const metrics: [string, string][] = [
    [t('m.open'), String(insights.open)],
    [t('m.decided'), String(insights.decided)],
    [t('m.avgDays'), insights.avgDays === null ? '—' : String(insights.avgDays)],
    [t('m.onTime'), insights.onTimePct === null ? '—' : `${insights.onTimePct}%`],
    [t('m.returns'), String(insights.returns)],
    [t('m.aiAsIs'), insights.aiUsed ? `${insights.aiAcceptedAsIs}/${insights.aiUsed}` : '—'],
  ]

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">{t('all.title')}</h1>

      <section aria-label={t('all.metrics')}>
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {metrics.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex flex-col gap-3">
        <ApplicationFilters
          key={JSON.stringify(filters)}
          villages={villages}
          initial={{ q: filters.q, status: filters.status, urgency: filters.urgency, village: filters.village }}
        />
        <p className="text-xs text-muted" aria-live="polite">
          {tn('all.count', items.length)}
        </p>
        {items.length ? (
          <ApplicationList items={items} lang={lang} showStatus />
        ) : (
          <p className="border-y border-line py-10 text-center text-sm text-muted">{t('all.empty')}</p>
        )}
      </div>
    </div>
  )
}
