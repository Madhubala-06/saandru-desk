import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Hourglass } from 'lucide-react'
import { ActionPanel } from '@/components/action-panel'
import { DocumentsCard, FactsCard, HistoryTimeline, Stepper, VerificationCard } from '@/components/application-detail'
import { StatusBadge, UrgencyBadge } from '@/components/badges'
import { Alert, Card, Skeleton } from '@/components/ui'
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
            <UrgencyBadge urgency={urgencyOf(app.status, app.dueAt)} days={daysLeft(app.dueAt)} />
          </div>
        </div>
        <Stepper status={app.status} />
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="flex flex-col gap-5 lg:col-span-3">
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
          <FactsCard app={app} />
        </div>
        <div className="flex flex-col gap-5 lg:col-span-2">
          <DocumentsCard app={app} />
          <HistoryTimeline events={app.events} />
        </div>
      </div>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <span className="sr-only">ஏற்றுகிறது (loading)</span>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-36" />
      <div className="grid gap-5 lg:grid-cols-5">
        <Skeleton className="h-96 lg:col-span-3" />
        <Skeleton className="h-96 lg:col-span-2" />
      </div>
    </div>
  )
}
