import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { ActionPanel } from '@/components/action-panel'
import {
  DetailsSection,
  DocumentsSection,
  History,
  Stepper,
  VerificationSection,
} from '@/components/application-detail'
import { DetailSkeleton, HistorySkeleton } from '@/components/skeletons'
import { SlaMeter, StatusDot } from '@/components/status'
import { Note } from '@/components/ui'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { requireUser } from '@/lib/auth'
import { personName, villageName } from '@/lib/data-en'
import { checkDocuments, checkNames } from '@/lib/documents'
import { formatDateIST } from '@/lib/format'
import { translator, type MessageKey } from '@/lib/i18n'
import { ROLE_LABELS } from '@/lib/labels'
import { getLang } from '@/lib/lang'
import { getApplication, getHistory } from '@/lib/queries'
import { daysLeft, urgencyOf } from '@/lib/sla'
import { isClosed, ownerOf } from '@/lib/workflow'

export default function ApplicationPage({ params }: PageProps<'/applications/[id]'>) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ApplicationDetail params={params} />
    </Suspense>
  )
}

const TABS = ['action', 'details', 'documents', 'history'] as const

async function ApplicationDetail({ params }: { params: PageProps<'/applications/[id]'>['params'] }) {
  const { id } = await params
  // Every role may view every file, so the file and its history are fetched at the same time as
  // the user lookup. The history is awaited later, inside its own Suspense boundary.
  const history = getHistory(id)
  history.catch(() => {})
  const [user, lang, app] = await Promise.all([requireUser(), getLang(), getApplication(id)])
  if (!app) notFound()
  const { t } = translator(lang)

  const owner = ownerOf(app.status)
  const canAct = owner === user.role
  const docs = checkDocuments(app.incomeType, app.documents)
  const names = checkNames(app)
  const name = personName(app.applicantNameTa, app.applicantName, lang)

  const side = canAct ? (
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
  ) : isClosed(app.status) ? (
    <div className="rounded-lg border border-line p-4 text-sm">
      <StatusDot status={app.status} lang={lang} className="font-medium" />
      <p className="mt-1 text-muted">
        {app.decidedAt ? t('app.decidedOn', { date: formatDateIST(app.decidedAt) }) : t('app.closed')}
      </p>
    </div>
  ) : (
    owner && (
      <div className="rounded-lg border border-line p-4">
        <Note tone="neutral">{t('app.viewOnly', { role: ROLE_LABELS[owner][lang] })}</Note>
      </div>
    )
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <nav className="flex items-center gap-1 text-[13px] text-muted">
          <Link href="/" className="-ml-1 inline-flex min-h-9 items-center gap-0.5 rounded-md px-1 hover:text-ink">
            <ChevronLeft size={15} aria-hidden />
            {t('nav.queue')}
          </Link>
          <span aria-hidden>/</span>
          <span className="truncate font-mono text-xs text-ink">{app.refNo}</span>
        </nav>
        <header className="flex flex-col gap-1.5">
          <h1 className="flex flex-wrap items-baseline gap-x-3 text-2xl font-semibold">
            <span lang={name.primaryLang}>{name.primary}</span>
            {name.secondary && (
              <span
                className="font-sans text-base font-normal text-muted"
                lang={name.primaryLang === 'ta' ? 'en' : 'ta'}
              >
                {name.secondary}
              </span>
            )}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
            <StatusDot status={app.status} lang={lang} className="text-ink" />
            {!isClosed(app.status) && (
              <SlaMeter urgency={urgencyOf(app.status, app.dueAt)} days={daysLeft(app.dueAt)} lang={lang} focusable />
            )}
            <span lang={lang}>{villageName(app, lang)}</span>
          </div>
        </header>
        <Stepper status={app.status} lang={lang} />
      </div>

      {/* Phones and tablets: one section at a time in underline tabs. Desktop (lg+): the file on
          the left and a sticky action panel on the right, every panel shown and the tab list
          hidden. Panels are force-mounted so the action form exists only once on the page. */}
      <Tabs defaultValue="action" className="gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-10">
        <TabsList
          variant="line"
          className="sticky top-13 z-20 -mx-4 flex h-auto w-auto justify-start gap-0 overflow-x-auto rounded-none [scrollbar-width:none] border-b border-line bg-white px-2 group-data-[orientation=horizontal]/tabs:h-auto sm:-mx-6 sm:px-4 lg:hidden"
        >
          {TABS.map((v) => (
            <TabsTrigger
              key={v}
              value={v}
              className="min-h-11 flex-none px-3 text-sm text-muted after:bottom-[-1px] after:h-0.5 data-[state=active]:font-medium data-[state=active]:text-ink"
            >
              {t(`tab.${v}` as MessageKey)}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-1">
          <TabsContent value="details" forceMount tabIndex={-1} className={panelClass}>
            <DetailsSection app={app} lang={lang} />
            <div className="hidden lg:block">
              <VerificationSection app={app} lang={lang} />
            </div>
          </TabsContent>
          <TabsContent value="documents" forceMount tabIndex={-1} className={panelClass}>
            <DocumentsSection app={app} lang={lang} />
          </TabsContent>
          <TabsContent value="history" forceMount tabIndex={-1} className={panelClass}>
            <Suspense fallback={<HistorySkeleton />}>
              <History appId={app.id} events={history} lang={lang} />
            </Suspense>
          </TabsContent>
        </div>

        <aside className="lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:p-px lg:[scrollbar-width:thin]">
          <TabsContent value="action" forceMount tabIndex={-1} className={panelClass}>
            {side}
            <div className="lg:hidden">
              <VerificationSection app={app} lang={lang} />
            </div>
          </TabsContent>
        </aside>
      </Tabs>
    </div>
  )
}

// Inactive panels are hidden only below lg; on desktop every panel shows.
const panelClass = 'flex flex-col gap-6 data-[state=inactive]:hidden lg:data-[state=inactive]:flex empty:hidden'
