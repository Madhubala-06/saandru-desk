'use client'

import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { useFormStatus } from 'react-dom'
import { aiAssistAction } from '@/app/actions/ai'
import { workflowAction, type ActionState } from '@/app/actions/workflow'
import type { FieldSummary, ReviewSuggestion } from '@/lib/ai/assist'
import { DOCS, type DocCode } from '@/lib/documents'
import { formatRupees } from '@/lib/format'
import { incomeDifference } from '@/lib/income'
import { RECOMMENDATION_LABELS, STATUS_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { Recommendation, Status } from '@/lib/workflow'
import { AiBox } from './ai-box'
import { ConfirmSubmit } from './confirm-submit'
import GlareHover from './react-bits/glare-hover'
import { IncomeDiffNote } from './income-diff-note'
import { useT } from './lang-provider'
import { Field, Note } from './ui'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { RadioGroup as RadioGroupRoot, RadioGroupItem } from './ui/radio-group'
import { Textarea } from './ui/textarea'

export type PanelApp = {
  id: string
  status: Status
  declaredIncome: number
  observedIncome: number | null
  certifiedIncome: number | null
  riRecommendation: string | null
  returnReason: string | null
  documents: string[]
  missingDocs: number
  nameIssue: 'match' | 'minor' | 'mismatch'
}

// The one boxed element on the application page: the form for the current step.
export function ActionPanel({ app }: { app: PanelApp }) {
  const { t, lang } = useT()
  const [state, formAction] = useActionState<ActionState, FormData>(workflowAction, {})
  const [ai, setAi] = useState<{ text: string; source: string } | null>(null)
  const formId = `action-form-${app.id}`

  const body = (() => {
    switch (app.status) {
      case 'DOC_CHECK':
        return <ClerkDocCheck app={app} setAi={setAi} formId={formId} resetKey={state} />
      case 'RETURNED':
        return <ClerkReturned app={app} />
      case 'FIELD_VERIFICATION':
        return <VaoFieldVerification app={app} setAi={setAi} />
      case 'RI_REVIEW':
        return <RiReview app={app} setAi={setAi} />
      case 'TAHSILDAR_DECISION':
        return <TahsildarDecision app={app} ai={ai} setAi={setAi} formId={formId} resetKey={state} />
      default:
        return null
    }
  })()

  return (
    <section aria-labelledby={`${app.id}-action-h`} className="rounded-lg border border-line bg-white">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-4 py-3">
        <h2 id={`${app.id}-action-h`} className="text-[15px] font-semibold">
          {t('panel.title')}
        </h2>
        <span className="text-xs text-muted">{STATUS_LABELS[app.status][lang]}</span>
      </div>
      <form id={formId} action={formAction} className="flex flex-col gap-4 p-4">
        <input type="hidden" name="applicationId" value={app.id} />
        <input type="hidden" name="aiSuggestion" value={ai?.text ?? ''} />
        <input type="hidden" name="aiSource" value={ai?.source ?? ''} />
        {body}
        {state.error && <Note tone="red">{state.error}</Note>}
      </form>
    </section>
  )
}

type SetAi = (v: { text: string; source: string } | null) => void

// Only the VAO step uses dictation; it renders nothing where speech recognition is missing.
const VoiceDictation = dynamic(() => import('./voice-dictation').then((m) => m.VoiceDictation), { ssr: false })

// Only needed inside the Tahsildar's confirm dialog when the AI letter was edited.
const RewriteDiff = dynamic(() => import('./react-bits/rewrite-diff').then((m) => m.RewriteDiff))
type Confirmable = { formId: string; resetKey: unknown }

function SubmitButton({ action, children, disabled }: { action: string; children: ReactNode; disabled?: boolean }) {
  const { t } = useT()
  const { pending, data } = useFormStatus()
  const mine = pending && data?.get('action') === action
  return (
    <GlareHover borderRadius="6px" glareColor="#ffffff" glareOpacity={0.35} className="w-full sm:w-auto">
      <Button type="submit" name="action" value={action} className="w-full sm:w-auto" disabled={pending || disabled}>
        {mine ? t('panel.saving') : children}
      </Button>
    </GlareHover>
  )
}

// ---------- Step 1: clerk document check ----------

function ClerkDocCheck({ app, setAi, formId, resetKey }: { app: PanelApp; setAi: SetAi } & Confirmable) {
  const { t, tn } = useT()
  const [note, setNote] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const hasIssues = app.missingDocs > 0 || app.nameIssue === 'mismatch'
  return (
    <>
      <Intro>{t('clerk.intro')}</Intro>
      {hasIssues ? (
        <Note tone="amber">
          {app.missingDocs > 0 && <p>{tn('clerk.missing', app.missingDocs)}</p>}
          {app.nameIssue === 'mismatch' && <p>{t('clerk.name')}</p>}
        </Note>
      ) : app.nameIssue === 'minor' ? (
        <Note tone="amber">{t('clerk.minor')}</Note>
      ) : (
        <Note tone="green">{t('clerk.ok')}</Note>
      )}
      <AiBox
        buttonLabel={hasIssues ? t('clerk.aiMessage') : t('clerk.aiSummary')}
        fieldId={`${app.id}-note`}
        request={() => aiAssistAction({ applicationId: app.id, step: 'doc' })}
        onUse={(r) => {
          setNote(r.text)
          setAi({ text: r.text, source: r.source })
        }}
      />
      <Field label={t('clerk.note')} htmlFor={`${app.id}-note`} hint={t('clerk.noteHint')}>
        <Textarea id={`${app.id}-note`} name="note" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {hasIssues && (
        <label className="flex min-h-11 items-start gap-2.5 text-sm sm:min-h-0">
          <input
            type="checkbox"
            className="mt-[3px] size-4 accent-brand-700"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          <span>{t('clerk.override')}</span>
        </label>
      )}
      <ButtonRow>
        <SubmitButton action="FORWARD" disabled={hasIssues && !confirmed}>
          {t('clerk.forward')}
        </SubmitButton>
        <ConfirmSubmit
          formId={formId}
          action="RETURN"
          resetKey={resetKey}
          variant="secondary"
          disabled={!note.trim()}
          label={t('clerk.return')}
          title={t('clerk.returnTitle')}
          description={t('clerk.returnDesc')}
          confirmLabel={t('clerk.returnConfirm')}
        >
          <DialogText label={t('clerk.message')} text={note} />
        </ConfirmSubmit>
      </ButtonRow>
    </>
  )
}

// ---------- Returned: clerk marks documents received ----------

function ClerkReturned({ app }: { app: PanelApp }) {
  const { t, lang } = useT()
  const notSubmitted = (Object.keys(DOCS) as DocCode[]).filter((d) => !app.documents.includes(d))
  return (
    <>
      <Intro>{t('returned.intro')}</Intro>
      {app.returnReason && (
        <div className="border-l-2 border-amber-400 pl-3 text-sm">
          <p className="text-xs font-medium text-muted">{t('returned.reason')}</p>
          <p className="whitespace-pre-wrap" lang="ta">
            {app.returnReason}
          </p>
        </div>
      )}
      <fieldset className="flex flex-col">
        <legend className="mb-1.5 text-[13px] font-medium">{t('returned.docs')}</legend>
        <div className="divide-y divide-line rounded-md border border-line">
          {notSubmitted.map((d) => (
            <label key={d} className="flex min-h-11 items-center gap-2.5 px-3 text-sm hover:bg-zinc-50 sm:min-h-9">
              <input type="checkbox" name="documents" value={d} className="size-4 accent-brand-700" />
              {DOCS[d][lang]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={t('panel.noteOptional')} htmlFor={`${app.id}-note`}>
        <Textarea id={`${app.id}-note`} name="note" className="min-h-20" />
      </Field>
      <ButtonRow>
        <SubmitButton action="DOCS_RECEIVED">{t('returned.submit')}</SubmitButton>
      </ButtonRow>
    </>
  )
}

// ---------- Step 2: VAO field verification ----------

function VaoFieldVerification({ app, setAi }: { app: PanelApp; setAi: SetAi }) {
  const { t, lang } = useT()
  const [notes, setNotes] = useState('')
  const [income, setIncome] = useState('')
  const [summary, setSummary] = useState('')
  const observed = income ? Number(income.replace(/[,\s]/g, '')) : null
  const diff = incomeDifference(app.declaredIncome, observed)
  return (
    <>
      <Intro>{t('vao.intro')}</Intro>
      <Field label={t('vao.notes')} htmlFor={`${app.id}-note`} hint={t('vao.notesHint')}>
        <Textarea
          id={`${app.id}-note`}
          name="note"
          required
          className="min-h-36"
          placeholder={t('vao.placeholder')}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          lang="ta"
        />
        <VoiceDictation onText={(text) => setNotes((prev) => (prev.trim() ? `${prev.trimEnd()} ${text}` : text))} />
      </Field>
      <Field label={t('vao.income')} htmlFor={`${app.id}-observedIncome`}>
        <Input
          id={`${app.id}-observedIncome`}
          name="observedIncome"
          inputMode="numeric"
          required
          className="tabular-nums"
          value={income}
          onChange={(e) => setIncome(e.target.value.replace(/[^\d,]/g, ''))}
          placeholder={t('vao.incomePlaceholder', { amount: formatRupees(app.declaredIncome) })}
        />
      </Field>
      {diff && (
        <IncomeDiffNote
          lang={lang}
          declared={app.declaredIncome}
          observed={observed!}
          flagged={diff.flagged}
          percent={diff.percent}
          direction={diff.direction}
        />
      )}
      <AiBox<FieldSummary>
        buttonLabel={t('vao.ai')}
        fieldId={`${app.id}-finalText`}
        disabled={!notes.trim()}
        disabledHint={t('vao.aiDisabled')}
        request={() =>
          aiAssistAction({ applicationId: app.id, step: 'field', fieldNotes: notes, observedIncome: observed })
        }
        onUse={(r) => {
          setSummary(r.text)
          setAi({ text: r.text, source: r.source })
          if (!income && r.data?.observedIncome) setIncome(String(r.data.observedIncome))
        }}
      />
      <Field label={t('vao.summary')} htmlFor={`${app.id}-finalText`}>
        <Textarea
          id={`${app.id}-finalText`}
          name="finalText"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </Field>
      <ButtonRow>
        <SubmitButton action="FORWARD" disabled={!notes.trim() || !income}>
          {t('vao.forward')}
        </SubmitButton>
      </ButtonRow>
    </>
  )
}

// ---------- Step 3: RI review ----------

function RiReview({ app, setAi }: { app: PanelApp; setAi: SetAi }) {
  const { t, lang } = useT()
  const [rec, setRec] = useState<Recommendation | ''>('')
  const [remarks, setRemarks] = useState('')
  const [certified, setCertified] = useState(String(app.observedIncome ?? app.declaredIncome))
  return (
    <>
      <Intro>{t('ri.intro')}</Intro>
      <AiBox<ReviewSuggestion>
        buttonLabel={t('ri.ai')}
        fieldId={`${app.id}-note`}
        request={() => aiAssistAction({ applicationId: app.id, step: 'review' })}
        onUse={(r) => {
          if (r.data) {
            setRec(r.data.recommendation)
            setCertified(String(r.data.certifiedIncome))
            setRemarks(r.data.reasons.join('\n'))
          } else setRemarks(r.text)
          setAi({ text: r.text, source: r.source })
        }}
      />
      <RadioGroup
        idPrefix={app.id}
        name="recommendation"
        legend={t('ri.rec')}
        value={rec}
        onChange={(v) => setRec(v as Recommendation)}
        options={(['APPROVE', 'RETURN', 'REJECT'] as const).map((k) => ({
          value: k,
          label: RECOMMENDATION_LABELS[k][lang],
        }))}
      />
      <Field label={t('ri.certified')} htmlFor={`${app.id}-certifiedIncome`}>
        <Input
          id={`${app.id}-certifiedIncome`}
          name="certifiedIncome"
          inputMode="numeric"
          required
          className="tabular-nums"
          value={certified}
          onChange={(e) => setCertified(e.target.value.replace(/[^\d,]/g, ''))}
        />
      </Field>
      <Field label={t('ri.remarks')} htmlFor={`${app.id}-note`}>
        <Textarea
          id={`${app.id}-note`}
          name="note"
          required
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </Field>
      <ButtonRow>
        <SubmitButton action="FORWARD" disabled={!rec || !remarks.trim()}>
          {t('ri.forward')}
        </SubmitButton>
      </ButtonRow>
    </>
  )
}

// ---------- Step 4: Tahsildar decision ----------

type Decision = 'APPROVE' | 'REJECT' | 'RETURN'

const DECISION_ORDER: Decision[] = ['APPROVE', 'RETURN', 'REJECT']
const DECISION_VARIANT: Record<Decision, 'approve' | 'secondary' | 'destructive'> = {
  APPROVE: 'approve',
  RETURN: 'secondary',
  REJECT: 'destructive',
}
const DECISION_DOT: Record<Decision, string> = {
  APPROVE: 'bg-green-600',
  RETURN: 'bg-amber-500',
  REJECT: 'bg-red-600',
}

function TahsildarDecision({
  app,
  ai,
  setAi,
  formId,
  resetKey,
}: { app: PanelApp; ai: { text: string } | null; setAi: SetAi } & Confirmable) {
  const { t, lang } = useT()
  const initial = (['APPROVE', 'REJECT', 'RETURN'] as const).find((d) => d === app.riRecommendation) ?? 'APPROVE'
  const [decision, setDecision] = useState<Decision>(initial)
  const [reason, setReason] = useState('')
  const [letter, setLetter] = useState('')
  const [certified, setCertified] = useState(String(app.certifiedIncome ?? app.observedIncome ?? app.declaredIncome))
  const needsReason = decision !== 'APPROVE'
  const riRec = (['APPROVE', 'REJECT', 'RETURN'] as const).find((d) => d === app.riRecommendation)
  const differsFromRi = riRec !== undefined && riRec !== decision
  const certifiedNumber = Number(certified.replace(/,/g, '')) || 0
  const editedAi = ai && ai.text.trim() !== letter.trim() ? ai.text : null
  return (
    <>
      <Intro>{t('tah.intro')}</Intro>
      <RadioGroup
        idPrefix={app.id}
        name="decision"
        legend={t('tah.decision')}
        value={decision}
        onChange={(v) => {
          setDecision(v as Decision)
          setLetter('')
          setAi(null)
        }}
        options={DECISION_ORDER.map((k) => ({
          value: k,
          label: t(`dec.${k}`),
          hint: riRec === k ? t('tah.riRecommended') : undefined,
        }))}
      />
      {needsReason ? (
        <Field label={t('tah.reason')} htmlFor={`${app.id}-note`}>
          <Textarea
            id={`${app.id}-note`}
            name="note"
            required
            className="min-h-20"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      ) : (
        <Field label={t('tah.certified')} htmlFor={`${app.id}-certifiedIncome`}>
          <Input
            id={`${app.id}-certifiedIncome`}
            name="certifiedIncome"
            inputMode="numeric"
            required
            className="tabular-nums"
            value={certified}
            onChange={(e) => setCertified(e.target.value.replace(/[^\d,]/g, ''))}
          />
        </Field>
      )}
      <AiBox
        buttonLabel={t('tah.ai')}
        fieldId={`${app.id}-finalText`}
        disabled={needsReason && !reason.trim()}
        disabledHint={t('tah.aiDisabled')}
        request={() =>
          aiAssistAction({
            applicationId: app.id,
            step: 'letter',
            decision,
            reason,
            certifiedIncome: certifiedNumber,
          })
        }
        onUse={(r) => {
          setLetter(r.text)
          setAi({ text: r.text, source: r.source })
        }}
      />
      <Field label={t('tah.letter')} htmlFor={`${app.id}-finalText`}>
        <Textarea
          id={`${app.id}-finalText`}
          name="finalText"
          required
          className="min-h-44"
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          lang="ta"
        />
      </Field>
      <ButtonRow>
        <ConfirmSubmit
          formId={formId}
          action={decision}
          resetKey={resetKey}
          variant={DECISION_VARIANT[decision]}
          disabled={!letter.trim() || (needsReason ? !reason.trim() : !certifiedNumber)}
          label={t(`decBtn.${decision}`)}
          title={t('tah.confirmTitle')}
          description={decision === 'RETURN' ? t('tah.returnDesc') : t('tah.finalDesc')}
          confirmLabel={t(`decConfirm.${decision}`)}
          hold={decision === 'APPROVE' ? 'brand' : decision === 'REJECT' ? 'red' : undefined}
        >
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-muted">{t('tah.decisionLabel')}</dt>
            <dd className="inline-flex items-center gap-1.5 font-medium">
              <span className={cn('size-1.5 rounded-full', DECISION_DOT[decision])} aria-hidden />
              {t(`dec.${decision}`)}
            </dd>
            {decision === 'APPROVE' && (
              <>
                <dt className="text-muted">{t('tah.certOnLetter')}</dt>
                <dd className="tabular-nums">{formatRupees(certifiedNumber)}</dd>
              </>
            )}
          </dl>
          {differsFromRi && (
            <Note tone="amber">
              <p>{t('tah.differs', { rec: RECOMMENDATION_LABELS[riRec][lang] })}</p>
              <p className="text-[13px] opacity-80">{t('tah.differsNote')}</p>
            </Note>
          )}
          {needsReason && <DialogText label={t('panel.reason')} text={reason} />}
          {editedAi ? (
            <div className="min-w-0">
              <p className="mb-1 text-xs font-medium text-muted">{t('tah.letterChanges')}</p>
              <ScrollToFirstChange className="max-h-56 overflow-y-auto rounded-md bg-surface p-3 ring-1 ring-line">
                <RewriteDiff
                  original={editedAi}
                  revised={letter}
                  labels={{ removed: t('hist.diffRemoved'), added: t('hist.diffAdded') }}
                />
              </ScrollToFirstChange>
            </div>
          ) : (
            <DialogText label={t('tah.letter')} text={letter} tall />
          )}
        </ConfirmSubmit>
      </ButtonRow>
    </>
  )
}

// ---------- shared bits ----------

function Intro({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-muted">{children}</p>
}

function ButtonRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">{children}</div>
}

// Compact radio list (shadcn/ui RadioGroup on Radix): hairline rows in one box. The whole row
// is the label, and arrow keys move between options.
function RadioGroup({
  idPrefix,
  name,
  legend,
  value,
  onChange,
  options,
}: {
  idPrefix: string
  name: string
  legend: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string; hint?: string }[]
}) {
  const legendId = `${idPrefix}-${name}-legend`
  return (
    <div>
      <p id={legendId} className="mb-1.5 text-[13px] font-medium">
        {legend}
      </p>
      <RadioGroupRoot
        name={name}
        value={value}
        onValueChange={onChange}
        aria-labelledby={legendId}
        className="gap-0 divide-y divide-line rounded-md border border-line"
      >
        {options.map((o) => {
          const id = `${idPrefix}-${name}-${o.value}`
          return (
            <label
              key={o.value}
              htmlFor={id}
              className={cn(
                'flex min-h-11 cursor-pointer items-center gap-2.5 px-3 text-sm sm:min-h-9',
                value === o.value ? 'bg-zinc-50 font-medium' : 'hover:bg-zinc-50',
              )}
            >
              <RadioGroupItem id={id} value={o.value} />
              <span className="flex-1">{o.label}</span>
              {o.hint && <span className="text-xs font-normal text-muted">{o.hint}</span>}
            </label>
          )
        })}
      </RadioGroupRoot>
    </div>
  )
}

// Scroll box that opens at the first change, so the officer sees what they edited without
// scrolling through the unchanged part of the letter.
function ScrollToFirstChange({ children, className }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    const first = el?.querySelector<HTMLElement>('ins, del')
    if (el && first) el.scrollTop = Math.max(0, first.offsetTop - el.offsetTop - 32)
  })
  return (
    <div ref={box} className={cn('relative', className)}>
      {children}
    </div>
  )
}

// Read-only copy of what the officer typed, shown inside a confirm dialog.
function DialogText({ label, text, tall = false }: { label: string; text: string; tall?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-medium text-muted">{label}</p>
      <p
        className={cn(
          'overflow-y-auto rounded-md bg-surface p-3 break-words whitespace-pre-wrap ring-1 ring-line',
          tall ? 'max-h-56' : 'max-h-32',
        )}
        lang="ta"
      >
        {text}
      </p>
    </div>
  )
}
