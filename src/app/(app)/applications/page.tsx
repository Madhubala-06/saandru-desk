import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { ApplicationFilters } from '@/components/application-filters'
import { ApplicationList } from '@/components/application-list'
import { AllApplicationsSkeleton, MetricsSkeleton } from '@/components/skeletons'
import { withUserRole } from '@/lib/auth'
import { translator, type Lang } from '@/lib/i18n'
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
  const sp = await searchParams
  const filters = { status: one(sp.status), urgency: one(sp.urgency), q: one(sp.q), village: one(sp.village) }
  // The list (and the cached metrics) start at the same time as the user lookup; only the
  // Tahsildar gets them. Metrics stream in their own boundary so the list never waits for them.
  const [[user, data], lang] = await Promise.all([
    withUserRole(async (role) => {
      if (role !== 'TAHSILDAR') return null
      const insights = getInsights()
      insights.catch(() => {})
      return { list: await getAllApplications(filters), insights }
    }),
    getLang(),
  ])
  if (user.role !== 'TAHSILDAR' || !data) redirect('/')
  const { t, tn } = translator(lang)
  const { items, villages } = data.list

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">{t('all.title')}</h1>

      <section aria-label={t('all.metrics')} className="min-h-12">
        <Suspense fallback={<MetricsSkeleton />}>
          <Metrics insights={data.insights} lang={lang} />
        </Suspense>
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

async function Metrics({ insights, lang }: { insights: ReturnType<typeof getInsights>; lang: Lang }) {
  const m = await insights
  const { t } = translator(lang)
  const metrics: [string, string][] = [
    [t('m.open'), String(m.open)],
    [t('m.decided'), String(m.decided)],
    [t('m.avgDays'), m.avgDays === null ? '—' : String(m.avgDays)],
    [t('m.onTime'), m.onTimePct === null ? '—' : `${m.onTimePct}%`],
    [t('m.returns'), String(m.returns)],
    [t('m.aiAsIs'), m.aiUsed ? `${m.aiAcceptedAsIs}/${m.aiUsed}` : '—'],
  ]
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3">
      {metrics.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
