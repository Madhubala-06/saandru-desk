import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { ApplicationFilters } from '@/components/application-filters'
import { ApplicationList } from '@/components/application-list'
import { AllApplicationsSkeleton, MetricsSkeleton } from '@/components/skeletons'
import { withUserRole } from '@/lib/auth'
import { translator, type Lang } from '@/lib/i18n'
import { getLang } from '@/lib/lang'
import { formatUsd, type AiUsage } from '@/lib/ai/usage-summary'
import { AI_USAGE_DAYS, getAiUsage, getAllApplications, getInsights } from '@/lib/queries'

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
      const aiUsage = getAiUsage()
      aiUsage.catch(() => {})
      return { list: await getAllApplications(filters), insights, aiUsage }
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

      <Suspense fallback={null}>
        <AiUsageBlock usage={data.aiUsage} lang={lang} />
      </Suspense>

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

// One quiet line; open it for the per-feature table. Read from the AiCall table.
async function AiUsageBlock({ usage, lang }: { usage: Promise<AiUsage>; lang: Lang }) {
  const u = await usage.catch(() => null)
  if (!u) return null
  const { t } = translator(lang)
  const pct = (n: number | null) => (n === null ? '—' : `${n}%`)
  const ms = (n: number | null) => (n === null ? '—' : `${n} ms`)
  const num = (n: number) => n.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN')
  const rows = [
    ...u.byFeature.map((f) => ({ key: f.feature, label: t(`aiu.f.${f.feature}`), ...f })),
    { key: 'total', label: t('aiu.total'), ...u.total },
  ]
  return (
    <details className="group -mt-2 text-xs text-muted" data-testid="ai-usage">
      <summary className="cursor-pointer select-none hover:text-ink">
        <span className="font-medium text-ink">{t('aiu.title', { days: AI_USAGE_DAYS })}</span>
        {' · '}
        {u.total.calls
          ? t('aiu.summary', {
              calls: num(u.total.calls),
              cache: pct(u.total.cachePct),
              fallback: pct(u.total.fallbackPct),
              cost: formatUsd(u.total.costUsd),
            })
          : t('aiu.none')}
      </summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left tabular-nums">
          <thead>
            <tr className="border-b border-line">
              {(
                [
                  'aiu.feature',
                  'aiu.calls',
                  'aiu.cache',
                  'aiu.fallback',
                  'aiu.latency',
                  'aiu.tokens',
                  'aiu.cost',
                ] as const
              ).map((k) => (
                <th key={k} scope="col" className="py-1.5 pr-4 font-normal">
                  {t(k)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-ink">
            {rows.map((r) => (
              <tr key={r.key} className={r.key === 'total' ? 'border-t border-line font-medium' : undefined}>
                <th scope="row" className="py-1.5 pr-4 font-normal">
                  {r.label}
                </th>
                <td className="py-1.5 pr-4">{num(r.calls)}</td>
                <td className="py-1.5 pr-4">{pct(r.cachePct)}</td>
                <td className="py-1.5 pr-4">{pct(r.fallbackPct)}</td>
                <td className="py-1.5 pr-4">{ms(r.avgLatencyMs)}</td>
                <td className="py-1.5 pr-4">{num(r.tokens)}</td>
                <td className="py-1.5 pr-4">{formatUsd(r.costUsd)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1.5">{t('aiu.note')}</p>
      </div>
    </details>
  )
}
