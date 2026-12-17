import { Check, CircleDot, FileCheck2, FileX2, History, Landmark, UserCheck, UserRoundCheck, UserX } from 'lucide-react'
import clsx from 'clsx'
import { checkDocuments, checkNames, type NameMatch } from '@/lib/documents'
import { formatDateIST, formatDateTimeIST, formatRupees } from '@/lib/format'
import { incomeDifference } from '@/lib/income'
import {
  ACTION_LABELS,
  ACTOR_ROLE_LABELS,
  INCOME_TYPE_LABELS,
  RECOMMENDATION_LABELS,
  STATUS_LABELS,
} from '@/lib/labels'
import type { ApplicationWithEvents } from '@/lib/queries'
import { STEPS, stepNumber, type Status } from '@/lib/workflow'
import { SourceChip } from './ai-box'
import { IncomeDiffNote } from './action-panel'
import { Badge, Bi, Card, CardHeader } from './ui'

export function Stepper({ status }: { status: Status }) {
  const current = stepNumber(status)
  const closed = status === 'APPROVED' || status === 'REJECTED'
  const activeStep = STEPS.find((s) => s.step === current)
  return (
    <div>
      <ol className="grid grid-cols-4 gap-1.5" aria-label="பணிப்படிகள் (workflow steps)">
        {STEPS.map((s) => {
          const done = closed || (current !== null && s.step < current)
          const active = current === s.step
          return (
            <li key={s.step} aria-current={active ? 'step' : undefined} className="flex flex-col gap-1.5">
              <span
                className={clsx('h-1.5 rounded-full', done ? 'bg-brand-600' : active ? 'bg-brand-400' : 'bg-gray-200')}
              />
              <span className="hidden items-center gap-1 text-sm sm:flex">
                {done ? (
                  <Check size={14} className="shrink-0 text-brand-700" aria-hidden />
                ) : (
                  <CircleDot
                    size={14}
                    className={clsx('shrink-0', active ? 'text-brand-600' : 'text-gray-400')}
                    aria-hidden
                  />
                )}
                <span className={clsx('leading-tight', active ? 'font-semibold text-ink' : 'text-muted')}>
                  <span lang="ta">{STATUS_LABELS[s.status].ta}</span>
                  <span className="hidden text-[11px] sm:block">
                    {s.step}. {STATUS_LABELS[s.status].en}
                  </span>
                </span>
              </span>
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-sm sm:hidden">
        {activeStep ? (
          <>
            <span className="font-semibold" lang="ta">
              படி {activeStep.step}/4: {STATUS_LABELS[activeStep.status].ta}
            </span>{' '}
            <span className="text-xs text-muted">· {STATUS_LABELS[activeStep.status].en}</span>
          </>
        ) : (
          <span lang="ta">{STATUS_LABELS[status].ta}</span>
        )}
      </p>
    </div>
  )
}

export function FactsCard({ app }: { app: ApplicationWithEvents }) {
  const rows: [string, string, React.ReactNode][] = [
    [
      'விண்ணப்ப எண்',
      'Ref no.',
      <span key="r" className="font-mono text-sm">
        {app.refNo}
      </span>,
    ],
    ['தந்தை / கணவர் பெயர்', 'Parent / spouse', app.parentName],
    ['கிராமம்', 'Village', `${app.village}, ${app.taluk} வட்டம்`],
    ['நோக்கம்', 'Purpose', app.purpose],
    ['வருமான வகை', 'Income type', INCOME_TYPE_LABELS[app.incomeType].ta],
    ['அறிவித்த ஆண்டு வருமானம்', 'Declared yearly income', formatRupees(app.declaredIncome)],
    ['ஆதார் (கடைசி 4)', 'Aadhaar (last 4 only)', `XXXX XXXX ${app.aadhaarLast4}`],
    ['விண்ணப்பித்த நாள்', 'Applied on', formatDateIST(app.submittedAt)],
    ['கடைசி நாள்', 'Due by (15 days)', formatDateIST(app.dueAt)],
  ]
  return (
    <Card>
      <CardHeader title="விண்ணப்ப விவரம்" en="Application details" icon={<Landmark size={18} aria-hidden />} />
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-2 sm:p-5">
        {rows.map(([ta, en, v]) => (
          <div key={en} className="min-w-0">
            <dt className="text-xs text-muted">
              <span lang="ta">{ta}</span> · {en}
            </dt>
            <dd className="font-medium break-words" lang="ta">
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

export function VerificationCard({ app }: { app: ApplicationWithEvents }) {
  if (!app.fieldNotes && !app.riRecommendation && !app.decisionLetter) return null
  const diff = incomeDifference(app.declaredIncome, app.observedIncome)
  return (
    <Card>
      <CardHeader
        title="ஆய்வு மற்றும் பரிந்துரை"
        en="Verification and recommendation"
        icon={<UserCheck size={18} aria-hidden />}
      />
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        {app.fieldNotes && (
          <div>
            <h3 className="text-sm font-semibold">
              <Bi ta="கள ஆய்வுக் குறிப்பு (VAO)" en="Field notes" inline />
            </h3>
            <p className="mt-1 rounded-lg bg-surface p-3 text-sm whitespace-pre-wrap" lang="ta">
              {app.fieldNotes}
            </p>
            {app.observedIncome !== null && diff && (
              <div className="mt-2">
                <IncomeDiffNote
                  declared={app.declaredIncome}
                  observed={app.observedIncome}
                  flagged={diff.flagged}
                  percent={diff.percent}
                  direction={diff.direction}
                />
              </div>
            )}
          </div>
        )}
        {app.riRecommendation && (
          <div>
            <h3 className="text-sm font-semibold">
              <Bi ta="வருவாய் ஆய்வாளர் பரிந்துரை" en="RI recommendation" inline />
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  app.riRecommendation === 'APPROVE' ? 'green' : app.riRecommendation === 'REJECT' ? 'red' : 'amber'
                }
              >
                {RECOMMENDATION_LABELS[app.riRecommendation]?.ta}
              </Badge>
              {app.certifiedIncome !== null && (
                <span className="text-sm">
                  <span lang="ta">சான்றுக்கான வருமானம்</span>: <strong>{formatRupees(app.certifiedIncome)}</strong>
                </span>
              )}
            </div>
            {app.riRemarks && (
              <p className="mt-2 text-sm whitespace-pre-wrap" lang="ta">
                {app.riRemarks}
              </p>
            )}
          </div>
        )}
        {app.decisionLetter && (
          <div>
            <h3 className="text-sm font-semibold">
              <Bi ta="விண்ணப்பதாரருக்கான கடிதம்" en="Letter to applicant" inline />
            </h3>
            <p className="mt-1 rounded-lg border border-line p-3 text-sm whitespace-pre-wrap" lang="ta">
              {app.decisionLetter}
            </p>
          </div>
        )}
      </div>
    </Card>
  )
}

const nameTone: Record<NameMatch, { tone: 'green' | 'amber' | 'red'; ta: string; en: string }> = {
  match: { tone: 'green', ta: 'பொருந்துகிறது', en: 'Matches' },
  minor: { tone: 'amber', ta: 'சிறு எழுத்து வேறுபாடு', en: 'Minor spelling difference' },
  mismatch: { tone: 'red', ta: 'பொருந்தவில்லை', en: 'Does not match' },
}

export function DocumentsCard({ app }: { app: ApplicationWithEvents }) {
  const docs = checkDocuments(app.incomeType, app.documents)
  const names = checkNames(app)
  return (
    <Card>
      <CardHeader
        title="ஆவணச் சரிபார்ப்பு"
        en="Automatic document check"
        icon={<FileCheck2 size={18} aria-hidden />}
        right={
          docs.complete ? <Badge tone="green">முழுமை</Badge> : <Badge tone="amber">{docs.missing.length} இல்லை</Badge>
        }
      />
      <ul className="flex flex-col divide-y divide-line px-4 sm:px-5">
        {docs.items.map((d) => (
          <li key={d.en} className="flex items-center gap-3 py-2.5">
            {d.present ? (
              <FileCheck2 size={18} className="shrink-0 text-green-700" aria-label="உள்ளது (present)" />
            ) : (
              <FileX2 size={18} className="shrink-0 text-red-700" aria-label="இல்லை (missing)" />
            )}
            <Bi
              ta={d.ta}
              en={d.present ? d.en : `${d.en}: missing`}
              className={clsx('text-sm', !d.present && 'text-red-800')}
            />
          </li>
        ))}
      </ul>
      <div className="border-t border-line px-4 py-3 sm:px-5">
        <h3 className="mb-2 text-sm font-semibold">
          <Bi ta="பெயர் ஒப்பீடு" en={`Name check against "${app.applicantName}"`} />
        </h3>
        <ul className="flex flex-col gap-2">
          {names.checks.map((c) => {
            const t = nameTone[c.result]
            const Icon = c.result === 'match' ? UserRoundCheck : UserX
            return (
              <li key={c.document} className="flex items-start gap-3 text-sm">
                <Icon
                  size={18}
                  className={clsx(
                    'mt-0.5 shrink-0',
                    c.result === 'match' ? 'text-green-700' : c.result === 'minor' ? 'text-amber-700' : 'text-red-700',
                  )}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <div lang="ta">{c.ta}</div>
                  <div className="text-xs text-muted">&quot;{c.value}&quot;</div>
                </div>
                <Badge tone={t.tone}>
                  <span lang="ta">{t.ta}</span>
                  <span className="sr-only"> ({t.en})</span>
                </Badge>
              </li>
            )
          })}
        </ul>
      </div>
    </Card>
  )
}

export function HistoryTimeline({ events }: { events: ApplicationWithEvents['events'] }) {
  return (
    <Card>
      <CardHeader title="வரலாறு" en="History: every step, who and when" icon={<History size={18} aria-hidden />} />
      <ol className="flex flex-col px-4 py-4 sm:px-5">
        {[...events].reverse().map((e, i, arr) => {
          const label = ACTION_LABELS[e.action as keyof typeof ACTION_LABELS] ?? { ta: e.action, en: e.action }
          const role = ACTOR_ROLE_LABELS[e.actorRole] ?? { ta: e.actorRole, en: e.actorRole }
          const edited = e.aiSuggestion && e.finalText ? e.aiSuggestion.trim() !== e.finalText.trim() : null
          const dot =
            e.action === 'APPROVE'
              ? 'bg-green-600'
              : e.action === 'REJECT'
                ? 'bg-red-600'
                : e.action === 'RETURN'
                  ? 'bg-amber-500'
                  : 'bg-brand-600'
          return (
            <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
              {i < arr.length - 1 && <span className="absolute top-4 left-[7px] h-full w-px bg-line" aria-hidden />}
              <span
                className={clsx('relative mt-1.5 size-3.5 shrink-0 rounded-full ring-4 ring-white', dot)}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold" lang="ta">
                    {label.ta}
                  </span>
                  <span className="text-xs text-muted">{label.en}</span>
                </div>
                <div className="text-xs text-muted">
                  {e.actor && (
                    <>
                      <span lang="ta">{e.actor.name}</span> ·{' '}
                    </>
                  )}
                  <span lang="ta">{role.ta}</span> ({role.en}) ·{' '}
                  <time dateTime={e.createdAt.toISOString()}>{formatDateTimeIST(e.createdAt)}</time>
                </div>
                {e.fromStatus && e.toStatus && (
                  <div className="mt-1 text-xs text-muted" lang="ta">
                    {STATUS_LABELS[e.fromStatus].ta} → {STATUS_LABELS[e.toStatus].ta}
                  </div>
                )}
                {e.note && (
                  <p className="mt-1.5 rounded-lg bg-surface px-3 py-2 text-sm whitespace-pre-wrap" lang="ta">
                    {e.note}
                  </p>
                )}
                {e.aiSuggestion && (
                  <details className="mt-1.5 rounded-lg border border-line text-sm">
                    <summary className="flex min-h-10 cursor-pointer flex-wrap items-center gap-2 px-3 py-1.5">
                      <SourceChip source={e.aiSource ?? 'rules'} />
                      <span lang="ta">{edited ? 'அலுவலர் திருத்தினார்' : 'மாற்றமின்றி ஏற்கப்பட்டது'}</span>
                      <span className="text-xs text-muted">
                        {edited ? 'Officer edited the suggestion' : 'Accepted as is'}
                      </span>
                    </summary>
                    <div className="grid gap-2 border-t border-line p-3 sm:grid-cols-2">
                      <div>
                        <p className="mb-1 text-xs font-semibold text-muted">AI பரிந்துரை · AI suggestion</p>
                        <p className="whitespace-pre-wrap" lang="ta">
                          {e.aiSuggestion}
                        </p>
                      </div>
                      {e.finalText && (
                        <div>
                          <p className="mb-1 text-xs font-semibold text-muted">இறுதி உரை · Final (by officer)</p>
                          <p className="whitespace-pre-wrap" lang="ta">
                            {e.finalText}
                          </p>
                        </div>
                      )}
                    </div>
                  </details>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
