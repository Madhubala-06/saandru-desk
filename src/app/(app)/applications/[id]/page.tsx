import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Hourglass } from 'lucide-react'
import { ActionPanel } from '@/components/action-panel'
import { DocumentsCard, FactsCard, HistoryTimeline, Stepper, VerificationCard } from '@/components/application-detail'
import { StatusBadge, UrgencyBadge } from '@/components/badges'
import { DetailSkeleton } from '@/components/skeletons'
import { Alert, Card } from '@/components/ui'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { requireUser } from '@/lib/auth'
import { checkDocuments, checkNames } from '@/lib/documents'
import { ROLE_LABELS } from '@/lib/labels'
import { getApplication } from '@/lib/queries'
import { daysLeft, urgencyOf } from '@/lib/sla'
import { isClosed, ownerOf } from '@/lib/workflow'

export default function ApplicationPage({ params }: PageProps<'/applications/[id]'>) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ApplicationDetail params={params} />
    </Suspense>
  )
}

async function ApplicationDetail({ params }: { params: PageProps<'/applications/[id]'>['params'] }) {
  const user = await requireUser()
  const { id } = await params
  const app = await getApplication(id)
  if (!app) notFound()

  const owner = ownerOf(app.status)
  const canAct = owner === user.role
  const docs = checkDocuments(app.incomeType, app.documents)
  const names = checkNames(app)

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/"
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg pr-3 text-sm font-medium text-brand-700 hover:underline"
      >
        <ArrowLeft size={18} aria-hidden /> என் பணிகள் · Back to my queue
      </Link>

      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold" lang="ta">
              {app.applicantNameTa}
            </h1>
            <p className="text-sm text-muted">
              {app.applicantName} · <span lang="ta">{app.village}</span> ·{' '}
              <span className="font-mono">{app.refNo}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge status={app.status} />
            <UrgencyBadge urgency={urgencyOf(app.status, app.dueAt)} days={daysLeft(app.dueAt)} focusable />
          </div>
        </div>
        <Stepper status={app.status} />
      </Card>

      {/* Phones and tablets: one section at a time in tabs. Desktop (lg+): the two-column layout,
          with every panel shown and the tab list hidden. Panels are force-mounted so the action
          form exists only once on the page. */}
      <Tabs defaultValue="action" className="gap-4 lg:grid lg:grid-cols-5 lg:items-start lg:gap-5">
        <TabsList className="flex w-full gap-0.5 border border-line bg-white p-1 group-data-[orientation=horizontal]/tabs:h-auto lg:hidden">
          {TABS.map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="min-h-12 flex-auto flex-col gap-0 px-1.5 py-1.5 leading-tight whitespace-normal text-muted data-[state=active]:bg-brand-700 data-[state=active]:text-white data-[state=active]:shadow-none"
            >
              <span lang="ta" className="text-sm font-semibold">
                {t.ta}
              </span>
              <span className="text-[11px] font-normal opacity-90">{t.en}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="flex flex-col gap-5 lg:col-span-3">
          <TabsContent value="action" forceMount tabIndex={-1} className={panelClass}>
            {canAct ? (
              <ActionPanel
                app={{
                  id: app.id,
                  status: app.status,
                  declaredIncome: app.declaredIncome,
                  observedIncome: app.observedIncome,
                  certifiedIncome: app.certifiedIncome,
                  riRecommendation: app.riRecommendation,
                  returnReason: app.returnReason,
                  documents: app.documents,
                  missingDocs: docs.missing.length,
                  nameIssue: names.worst,
                }}
              />
            ) : (
              !isClosed(app.status) &&
              owner && (
                <Alert tone="brand" icon={<Hourglass size={18} aria-hidden />}>
                  <p lang="ta">இந்த விண்ணப்பம் தற்போது {ROLE_LABELS[owner].ta} அவர்களிடம் உள்ளது. நீங்கள் பார்க்க மட்டுமே முடியும்.</p>
                  <p className="text-xs">Currently with the {ROLE_LABELS[owner].en}. View only for you.</p>
                </Alert>
              )
            )}
            <VerificationCard app={app} />
          </TabsContent>
          <TabsContent value="details" forceMount tabIndex={-1} className={panelClass}>
            <FactsCard app={app} />
          </TabsContent>
        </div>
        <div className="flex flex-col gap-5 lg:col-span-2">
          <TabsContent value="documents" forceMount tabIndex={-1} className={panelClass}>
            <DocumentsCard app={app} />
          </TabsContent>
          <TabsContent value="history" forceMount tabIndex={-1} className={panelClass}>
            <HistoryTimeline events={app.events} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}

const TABS = [
  { value: 'action', ta: 'செயல்', en: 'Action' },
  { value: 'details', ta: 'விவரம்', en: 'Details' },
  { value: 'documents', ta: 'ஆவணங்கள்', en: 'Documents' },
  { value: 'history', ta: 'வரலாறு', en: 'History' },
]

// Inactive panels are hidden only below lg; on desktop every panel shows. Empty panels
// (for example no verification yet) take no space.
const panelClass = 'flex flex-col gap-5 data-[state=inactive]:hidden lg:data-[state=inactive]:flex empty:hidden'
