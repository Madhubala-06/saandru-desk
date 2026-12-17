import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BarChart3, Search } from 'lucide-react'
import { ApplicationList } from '@/components/application-list'
import { Bi, buttonStyles, Card, CardHeader, inputStyles, Skeleton } from '@/components/ui'
import { requireUser } from '@/lib/auth'
import { STATUS_LABELS } from '@/lib/labels'
import { getAllApplications, getInsights } from '@/lib/queries'
import { STATUSES } from '@/lib/workflow'

export default function AllApplicationsPage({ searchParams }: PageProps<'/applications'>) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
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

      <form
        className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
        role="search"
      >
        <label className="flex flex-col gap-1 text-sm font-medium lg:col-span-2">
          <Bi ta="தேடல்" en="Name or ref no." inline />
          <input name="q" defaultValue={filters.q} className={inputStyles} placeholder="எ.கா. முருகன் / REV103" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          <Bi ta="நிலை" en="Status" inline />
          <select name="status" defaultValue={filters.status ?? 'ALL'} className={inputStyles}>
            <option value="ALL">அனைத்தும் · All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s].ta} · {STATUS_LABELS[s].en}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          <Bi ta="அவசரம்" en="Urgency" inline />
          <select name="urgency" defaultValue={filters.urgency ?? 'ALL'} className={inputStyles}>
            <option value="ALL">அனைத்தும் · All</option>
            <option value="overdue">தாமதம் · Overdue</option>
            <option value="soon">3 நாளுக்குள் · Due soon</option>
            <option value="ok">நேரம் உள்ளது · On track</option>
            <option value="paused">ஆவணம் காத்திருப்பு · Returned</option>
            <option value="closed">முடிந்தவை · Closed</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          <Bi ta="கிராமம்" en="Village" inline />
          <select name="village" defaultValue={filters.village ?? ''} className={inputStyles}>
            <option value="">அனைத்தும் · All</option>
            {villages.map((v) => (
              <option key={v.villageEn} value={v.villageEn}>
                {v.village} · {v.villageEn}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
          <button type="submit" className={buttonStyles.primary}>
            <Search size={18} aria-hidden /> வடிகட்டு · Filter
          </button>
          <Link href="/applications" className={buttonStyles.secondary}>
            அழி · Clear
          </Link>
        </div>
      </form>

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
