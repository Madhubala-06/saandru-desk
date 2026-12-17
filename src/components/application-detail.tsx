import { Check, ChevronRight, UserCheck, UserX, X } from 'lucide-react'
import { personName, placeName, purposeText, villageName } from '@/lib/data-en'
import { checkDocuments, checkNames, type NameMatch } from '@/lib/documents'
import { formatDateIST, formatDateTimeIST, formatRupees } from '@/lib/format'
import { incomeDifference } from '@/lib/income'
import { translator, type Lang } from '@/lib/i18n'
import {
  ACTION_LABELS,
  ACTOR_ROLE_LABELS,
  INCOME_TYPE_LABELS,
  RECOMMENDATION_LABELS,
  STATUS_LABELS,
} from '@/lib/labels'
import type { ApplicationDetail, HistoryEvent } from '@/lib/queries'
import { cn } from '@/lib/utils'
import { STEPS, stepNumber, type Status } from '@/lib/workflow'
import { IncomeDiffNote } from './income-diff-note'
import { RewriteDiff } from './react-bits/rewrite-diff'
import { Section } from './ui'
import { Badge } from './ui/badge'

// Compact horizontal stepper: four dots on a line, labels from `sm` up.
export function Stepper({ status, lang }: { status: Status; lang: Lang }) {
  const { t } = translator(lang)
  const current = stepNumber(status)
  const closed = status === 'APPROVED' || status === 'REJECTED'
  const activeStep = STEPS.find((s) => s.step === current)
  return (
    <div>
      <ol className="flex items-center" aria-label={t('app.steps')}>
        {STEPS.map((s, i) => {
          const done = closed || (current !== null && s.step < current)
          const active = current === s.step
          return (
            <li
              key={s.step}
              aria-current={active ? 'step' : undefined}
              className={cn('flex items-center gap-2', i < STEPS.length - 1 && 'flex-1')}
            >
              <span
                className={cn(
                  'flex size-4 shrink-0 items-center justify-center rounded-full',
                  done && 'bg-zinc-800 text-white',
                  active && 'border-[1.5px] border-brand-700 bg-white',
                  !done && !active && 'border border-zinc-300 bg-white',
                )}
                aria-hidden
              >
                {done && <Check size={10} strokeWidth={3} />}
                {active && <span className="size-1.5 rounded-full bg-brand-700" />}
              </span>
              <span
                className={cn(
                  'hidden text-[13px] whitespace-nowrap sm:inline',
                  active ? 'font-medium text-ink' : 'text-muted',
                )}
              >
                <span className="sr-only">{t('app.stepOf', { n: s.step })}: </span>
                {STATUS_LABELS[s.status][lang]}
              </span>
              {i < STEPS.length - 1 && <span className="mx-1 h-px min-w-3 flex-1 bg-zinc-200" aria-hidden />}
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-[13px] sm:hidden">
        {activeStep ? (
          <>
            <span className="text-muted">{t('app.stepOf', { n: activeStep.step })} · </span>
            <span className="font-medium">{STATUS_LABELS[activeStep.status][lang]}</span>
          </>
        ) : (
          STATUS_LABELS[status][lang]
        )}
      </p>
    </div>
  )
}

export function DetailsSection({ app, lang }: { app: ApplicationDetail; lang: Lang }) {
  const { t } = translator(lang)
  const parent = personName(app.parentName, app.parentNameEn, lang)
  const rows: [string, React.ReactNode][] = [
    [
      t('f.ref'),
      <span key="ref" className="font-mono text-[13px]">
        {app.refNo}
      </span>,
    ],
    [
      t('f.parent'),
      <span key="parent" lang={parent.primaryLang}>
        {parent.primary}
        {lang === 'en' && parent.secondary && (
          <span className="ml-2 text-muted" lang="ta">
            {parent.secondary}
          </span>
        )}
      </span>,
    ],
    [
      t('f.village'),
      lang === 'en' ? (
        <span key="village">{villageName(app, lang)}</span>
      ) : (
        <span key="village">
          <span lang="ta">{app.village}</span> <span className="text-muted">{app.villageEn}</span>
        </span>
      ),
    ],
    [
      t('f.taluk'),
      <span key="taluk" lang={lang}>
        {placeName(app.taluk, lang)}, {placeName(app.district, lang)}
      </span>,
    ],
    [
      t('f.purpose'),
      <span key="purpose" lang={lang}>
        {purposeText(app, lang)}
      </span>,
    ],
    [t('f.incomeType'), INCOME_TYPE_LABELS[app.incomeType][lang]],
    [
      t('f.declared'),
      <span key="declared" className="tabular-nums">
        {formatRupees(app.declaredIncome)}
      </span>,
    ],
    [
      t('f.aadhaar'),
      <span key="aadhaar" className="font-mono text-[13px]">
        XXXX XXXX {app.aadhaarLast4}
      </span>,
    ],
    [t('f.applied'), formatDateIST(app.submittedAt)],
    [t('f.due'), formatDateIST(app.dueAt)],
  ]
  return (
    <Section title={t('sec.details')} id="sec-details" className="border-t-0 pt-0 lg:border-t lg:pt-5">
      <dl className="grid grid-cols-1 gap-x-6 text-sm sm:grid-cols-[minmax(9rem,15rem)_1fr]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="pt-1.5 text-muted sm:py-1.5">{label}</dt>
            <dd className="pb-1.5 break-words sm:py-1.5">{value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

const NAME_TONE: Record<NameMatch, string> = {
  match: 'text-green-700',
  minor: 'text-amber-700',
  mismatch: 'text-red-700',
}

export function DocumentsSection({ app, lang }: { app: ApplicationDetail; lang: Lang }) {
  const { t } = translator(lang)
  const docs = checkDocuments(app.incomeType, app.documents)
  const names = checkNames(app)
  return (
    <>
      <Section
        title={t('sec.documents')}
        id="sec-docs"
        className="border-t-0 pt-0 lg:border-t lg:pt-5"
        meta={
          docs.complete ? (
            t('docs.complete')
          ) : (
            <span className="font-medium text-red-700">{t('docs.missing', { n: docs.missing.length })}</span>
          )
        }
      >
        <ul className="grid grid-cols-1 gap-x-6 text-sm sm:grid-cols-2">
          {docs.items.map((d) => (
            <li key={d.en} className="flex items-start gap-2 py-1">
              {d.present ? (
                <Check size={15} className="mt-[3px] shrink-0 text-green-700" aria-label={t('doc.present')} />
              ) : (
                <X size={15} className="mt-[3px] shrink-0 text-red-700" aria-label={t('doc.missing')} />
              )}
              <span className={cn(!d.present && 'text-red-800')}>
                {d[lang]}
                {!d.present && <span className="ml-1.5 text-xs font-medium">· {t('doc.missing')}</span>}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t('sec.names')} id="sec-names" meta={t('names.against', { name: app.applicantName })}>
        <ul className="divide-y divide-line border-y border-line text-sm">
          {names.checks.map((c) => {
            const Icon = c.result === 'match' ? UserCheck : UserX
            return (
              <li key={c.document} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2">
                <span className="min-w-0 flex-1">{c[lang]}</span>
                <span className="text-[13px] text-muted">{c.value}</span>
                <span className={cn('inline-flex items-center gap-1 text-[13px]', NAME_TONE[c.result])}>
                  <Icon size={14} aria-hidden />
                  {t(`name.${c.result}`)}
                </span>
              </li>
            )
          })}
        </ul>
      </Section>
    </>
  )
}

export function VerificationSection({ app, lang }: { app: ApplicationDetail; lang: Lang }) {
  if (!app.fieldNotes && !app.riRecommendation && !app.decisionLetter) return null
  const { t } = translator(lang)
  const diff = incomeDifference(app.declaredIncome, app.observedIncome)
  return (
    <Section title={t('sec.verification')} id="sec-verification">
      <div className="flex flex-col gap-5 text-sm">
        {app.fieldNotes && (
          <div>
            <h3 className="mb-1 text-[13px] font-medium text-muted">{t('ver.fieldNotes')}</h3>
            <p className="whitespace-pre-wrap" lang="ta">
              {app.fieldNotes}
            </p>
            {app.observedIncome !== null && diff && (
              <IncomeDiffNote
                className="mt-2"
                lang={lang}
                declared={app.declaredIncome}
                observed={app.observedIncome}
                flagged={diff.flagged}
                percent={diff.percent}
                direction={diff.direction}
              />
            )}
          </div>
        )}
        {app.riRecommendation && (
          <div>
            <h3 className="mb-1 text-[13px] font-medium text-muted">{t('ver.riRec')}</h3>
            <p className="flex flex-wrap items-center gap-x-4">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    app.riRecommendation === 'APPROVE'
                      ? 'bg-green-600'
                      : app.riRecommendation === 'REJECT'
                        ? 'bg-red-600'
                        : 'bg-amber-500',
                  )}
                  aria-hidden
                />
                {RECOMMENDATION_LABELS[app.riRecommendation]?.[lang]}
              </span>
              {app.certifiedIncome !== null && (
                <span className="text-muted">
                  {t('ver.certified')}{' '}
                  <span className="text-ink tabular-nums">{formatRupees(app.certifiedIncome)}</span>
                </span>
              )}
            </p>
            {app.riRemarks && (
              <p className="mt-1 whitespace-pre-wrap" lang="ta">
                {app.riRemarks}
              </p>
            )}
          </div>
        )}
        {app.decisionLetter && (
          <div>
            <h3 className="mb-1 text-[13px] font-medium text-muted">{t('ver.letter')}</h3>
            <p className="rounded-md bg-surface p-3 whitespace-pre-wrap ring-1 ring-line" lang="ta">
              {app.decisionLetter}
            </p>
          </div>
        )}
      </div>
    </Section>
  )
}

// Streams in after the rest of the page (see HistorySkeleton): the event log is the slowest part.
export async function History({ events, lang }: { events: Promise<HistoryEvent[]>; lang: Lang }) {
  return <HistorySection events={await events} lang={lang} />
}

export function HistorySection({ events, lang }: { events: HistoryEvent[]; lang: Lang }) {
  const { t } = translator(lang)
  return (
    <Section title={t('sec.history')} id="sec-history" className="border-t-0 pt-0 lg:border-t lg:pt-5">
      <ol className="flex flex-col">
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
                  : 'bg-zinc-400'
          const actor = e.actor ? personName(e.actor.name, e.actor.nameEn, lang) : null
          return (
            <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
              {i < arr.length - 1 && <span className="absolute top-3 bottom-0 left-[3.5px] w-px bg-line" aria-hidden />}
              <span
                className={cn('relative mt-[7px] size-2 shrink-0 rounded-full ring-4 ring-white', dot)}
                aria-hidden
              />
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-medium">{label[lang]}</div>
                <div className="text-xs text-muted">
                  {actor && (
                    <>
                      <span lang={actor.primaryLang}>{actor.primary}</span> ·{' '}
                    </>
                  )}
                  {role[lang]} · <time dateTime={e.createdAt.toISOString()}>{formatDateTimeIST(e.createdAt)}</time>
                </div>
                {e.fromStatus && e.toStatus && (
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                    {STATUS_LABELS[e.fromStatus][lang]}
                    <ChevronRight size={12} aria-hidden />
                    {STATUS_LABELS[e.toStatus][lang]}
                  </div>
                )}
                {e.note && (
                  <p className="mt-1.5 whitespace-pre-wrap text-zinc-800" lang="ta">
                    {e.note}
                  </p>
                )}
                {e.aiSuggestion && (
                  <details className="group mt-1.5">
                    <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-xs text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                      <ChevronRight size={12} className="transition-transform group-open:rotate-90" aria-hidden />
                      <Badge>{e.aiSource ?? 'rules'}</Badge>
                      {edited ? t('hist.edited') : t('hist.asIs')}
                    </summary>
                    <div className="mt-1 border-l border-line pl-3">
                      {edited && e.finalText ? (
                        <>
                          <p className="mb-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
                            <span className="font-medium text-ink">{t('hist.diffTitle')}</span>
                            <span aria-hidden>·</span>
                            <span>
                              <span className="text-red-800 line-through decoration-red-400/70">
                                {t('hist.diffRemoved')}
                              </span>{' '}
                              <span className="text-green-900">{t('hist.diffAdded')}</span>
                            </span>
                            {lang === 'en' && (
                              <>
                                <span aria-hidden>·</span>
                                <span>{t('data.inTamil')}</span>
                              </>
                            )}
                          </p>
                          <RewriteDiff
                            original={e.aiSuggestion}
                            revised={e.finalText}
                            labels={{ removed: t('hist.diffRemoved'), added: t('hist.diffAdded') }}
                          />
                        </>
                      ) : (
                        <>
                          <p className="mb-0.5 text-xs font-medium text-muted">
                            {t('hist.suggestion')}
                            {lang === 'en' && <span className="font-normal"> · {t('data.inTamil')}</span>}
                          </p>
                          <p className="whitespace-pre-wrap" lang="ta">
                            {e.aiSuggestion}
                          </p>
                        </>
                      )}
                    </div>
                  </details>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </Section>
  )
}
