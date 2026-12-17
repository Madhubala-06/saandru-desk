import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { BarChart3 } from 'lucide-react'
import { ApplicationFilters } from '@/components/application-filters'
import { ApplicationList } from '@/components/application-list'
import { AllApplicationsSkeleton } from '@/components/skeletons'
import { Bi, Card, CardHeader } from '@/components/ui'
import { requireUser } from '@/lib/auth'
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
  const user = await requireUser()
  if (user.role !== 'TAHSILDAR') redirect('/')
  const sp = await searchParams
  const filters = { status: one(sp.status), urgency: one(sp.urgency), q: one(sp.q), village: one(sp.village) }
  const [{ items, villages }, insights] = await Promise.all([getAllApplications(filters), getInsights()])

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">
        <Bi ta="அனைத்து விண்ணப்பங்கள்" en="All applications in the taluk" />
      </h1>

      <Card>
        <CardHeader
          title="செயல்திறன்"
          en="How the office is doing (from the history log)"
          icon={<BarChart3 size={18} aria-hidden />}
        />
        <dl className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 sm:p-5 lg:grid-cols-6">
          <Metric ta="நிலுவையில்" en="Open" value={String(insights.open)} />
          <Metric ta="முடிவு செய்யப்பட்டவை" en="Decided" value={String(insights.decided)} />
          <Metric
            ta="சராசரி நாட்கள்"
            en="Avg days to decision"
            value={insights.avgDays === null ? '—' : String(insights.avgDays)}
          />
          <Metric
            ta="காலக்கெடுவுக்குள்"
            en="Decided within 15 days"
            value={insights.onTimePct === null ? '—' : `${insights.onTimePct}%`}
          />
          <Metric ta="திருப்பி அனுப்பியவை" en="Returns (all time)" value={String(insights.returns)} />
          <Metric
            ta="AI மாற்றமின்றி ஏற்பு"
            en="AI suggestions used as is"
            value={insights.aiUsed ? `${insights.aiAcceptedAsIs}/${insights.aiUsed}` : '—'}
          />
        </dl>
      </Card>

      <ApplicationFilters
        key={JSON.stringify(filters)}
        villages={villages}
        initial={{ q: filters.q, status: filters.status, urgency: filters.urgency, village: filters.village }}
      />

      <p className="text-sm text-muted" aria-live="polite">
        {items.length} விண்ணப்பங்கள் · {items.length} applications
      </p>
      {items.length ? (
        <ApplicationList items={items} showStatus />
      ) : (
        <Card className="px-4 py-10 text-center">
          <p lang="ta">பொருந்தும் விண்ணப்பம் இல்லை</p>
          <p className="text-sm text-muted">No applications match these filters.</p>
        </Card>
      )}
    </div>
  )
}

function Metric({ ta, en, value }: { ta: string; en: string; value: string }) {
  return (
    <div>
      <dt className="text-sm leading-tight font-medium" lang="ta">
        {ta}
      </dt>
      <dd className="mt-1 text-2xl font-bold">{value}</dd>
      <dd className="text-[11px] leading-tight text-muted">{en}</dd>
    </div>
  )
}
