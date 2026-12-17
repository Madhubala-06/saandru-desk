'use client'

import { useActionState, useState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { AlertCircle, AlertTriangle, Check, CheckCircle2, FileInput, Send, Undo2, XCircle } from 'lucide-react'
import { aiAssistAction } from '@/app/actions/ai'
import { workflowAction, type ActionState } from '@/app/actions/workflow'
import type { FieldSummary, ReviewSuggestion } from '@/lib/ai/assist'
import { DOCS, type DocCode } from '@/lib/documents'
import { formatRupees } from '@/lib/format'
import { incomeDifference } from '@/lib/income'
import { cn } from '@/lib/utils'
import { RECOMMENDATION_LABELS } from '@/lib/labels'
import type { Recommendation, Status } from '@/lib/workflow'
import { AiBox } from './ai-box'
import { ConfirmSubmit } from './confirm-submit'
import { Alert, Badge, Bi, Card, Field } from './ui'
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

export function ActionPanel({ app }: { app: PanelApp }) {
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
        return <TahsildarDecision app={app} setAi={setAi} formId={formId} resetKey={state} />
      default:
        return null
    }
  })()

  return (
    <Card className="border-brand-500 shadow-sm ring-1 ring-brand-200">
      <div className="border-b border-line bg-brand-50 px-4 py-3 sm:px-5">
        <h2 className="text-lg font-semibold text-brand-900">
          <Bi ta="இப்போது உங்கள் பணி" en="Your action on this application" />
        </h2>
      </div>
      <form id={formId} action={formAction} className="flex flex-col gap-5 p-4 sm:p-5">
        <input type="hidden" name="applicationId" value={app.id} />
        <input type="hidden" name="aiSuggestion" value={ai?.text ?? ''} />
        <input type="hidden" name="aiSource" value={ai?.source ?? ''} />
        {body}
        {state.error && (
          <Alert tone="red" icon={<AlertCircle size={18} aria-hidden />}>
            {state.error}
          </Alert>
        )}
      </form>
    </Card>
  )
}

type SetAi = (v: { text: string; source: string } | null) => void
type Confirmable = { formId: string; resetKey: unknown }

function SubmitButton({
  action,
  icon,
  children,
  disabled,
}: {
  action: string
  icon: ReactNode
  children: ReactNode
  disabled?: boolean
}) {
  const { pending, data } = useFormStatus()
  const mine = pending && data?.get('action') === action
  return (
    <Button type="submit" name="action" value={action} className="w-full sm:w-auto" disabled={pending || disabled}>
      {icon}
      {mine ? 'சேமிக்கிறது…' : children}
    </Button>
  )
}

// ---------- Step 1: clerk document check ----------

function ClerkDocCheck({ app, setAi, formId, resetKey }: { app: PanelApp; setAi: SetAi } & Confirmable) {
  const [note, setNote] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const hasIssues = app.missingDocs > 0 || app.nameIssue === 'mismatch'
  return (
    <>
      <StepIntro
        ta="ஆவணங்களும் பெயர்களும் சரியா எனப் பார்க்கவும். சரியெனில் கள ஆய்வுக்கு அனுப்பவும்; இல்லையெனில் காரணத்துடன் திருப்பி அனுப்பவும்."
        en="Check documents and names. Forward to the VAO, or return to the citizen with a clear message."
      />
      {hasIssues ? (
        <Alert tone="amber" icon={<AlertTriangle size={18} aria-hidden />}>
          {app.missingDocs > 0 && <p lang="ta">{app.missingDocs} தேவையான ஆவணம் இல்லை.</p>}
          {app.nameIssue === 'mismatch' && <p lang="ta">ஆவணங்களில் பெயர் பொருந்தவில்லை.</p>}
          <p className="text-xs">Issues found by the automatic check. See the checklist.</p>
        </Alert>
      ) : app.nameIssue === 'minor' ? (
        <Alert tone="amber" icon={<AlertTriangle size={18} aria-hidden />}>
          <p lang="ta">ஆவணங்கள் முழுமை. பெயரின் எழுத்துக்கூட்டலில் சிறு வேறுபாடு உள்ளது; அதே நபரா என உறுதி செய்யவும்.</p>
          <p className="text-xs">
            Documents complete. Small spelling difference in the name: confirm it is the same person.
          </p>
        </Alert>
      ) : (
        <Alert tone="green" icon={<CheckCircle2 size={18} aria-hidden />}>
          <p lang="ta">தானியங்கிச் சரிபார்ப்பில் குறை இல்லை.</p>
          <p className="text-xs">Automatic check found no problems.</p>
        </Alert>
      )}
      <AiBox
        buttonLabel={hasIssues ? 'விண்ணப்பதாரருக்குச் செய்தி' : 'சுருக்கம் பெறு'}
        buttonEn={hasIssues ? 'Draft message to citizen' : 'Get summary'}
        request={() => aiAssistAction({ applicationId: app.id, step: 'doc' })}
        onUse={(r) => {
          setNote(r.text)
          setAi({ text: r.text, source: r.source })
        }}
        useLabel="குறிப்பில் சேர்"
      />
      <Field label="குறிப்பு / விண்ணப்பதாரருக்கான செய்தி" en="Note or message to citizen (needed to return)" htmlFor="note">
        <Textarea id="note" name="note" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {hasIssues && (
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 size-5 accent-brand-700"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          <span>
            <span lang="ta">குறைகள் இருந்தும் நானே சரிபார்த்து அனுப்புகிறேன்</span>
            <span className="block text-xs text-muted">I checked myself and still want to forward</span>
          </span>
        </label>
      )}
      <ButtonRow>
        <SubmitButton action="FORWARD" icon={<Send size={18} aria-hidden />} disabled={hasIssues && !confirmed}>
          கள ஆய்வுக்கு அனுப்பு <Small>Forward to VAO</Small>
        </SubmitButton>
        <ConfirmSubmit
          formId={formId}
          action="RETURN"
          resetKey={resetKey}
          variant="warn"
          icon={<Undo2 size={18} aria-hidden />}
          disabled={!note.trim()}
          label={
            <>
              திருப்பி அனுப்பு <Small>Return to citizen</Small>
            </>
          }
          title={<Bi ta="விண்ணப்பதாரருக்குத் திருப்பி அனுப்பவா?" en="Return this application to the citizen?" />}
          description={
            <>
              <p lang="ta">ஆவணங்கள் வரும் வரை 15 நாள் காலக்கெடு நிறுத்தி வைக்கப்படும்.</p>
              <p className="text-xs">The 15-day clock pauses until the citizen brings the documents.</p>
            </>
          }
          confirmLabel={<ButtonText ta="உறுதி செய்து திருப்பி அனுப்பு" en="Confirm return" />}
        >
          <DialogText label="விண்ணப்பதாரருக்கான செய்தி" en="Message to the citizen" text={note} />
        </ConfirmSubmit>
      </ButtonRow>
    </>
  )
}

// ---------- Returned: clerk marks documents received ----------

function ClerkReturned({ app }: { app: PanelApp }) {
  const notSubmitted = (Object.keys(DOCS) as DocCode[]).filter((d) => !app.documents.includes(d))
  return (
    <>
      <StepIntro
        ta="விண்ணப்பதாரர் புதிய ஆவணங்களைச் சமர்ப்பித்ததும், பெற்றவற்றைத் தேர்ந்தெடுத்து மீண்டும் சரிபார்ப்புக்கு அனுப்பவும். 15 நாள் காலக்கெடு மீண்டும் தொடங்கும்."
        en="When the citizen brings the documents, tick what was received. The file goes back to step 1 and the 15-day clock restarts."
      />
      {app.returnReason && (
        <Alert tone="amber" icon={<Undo2 size={18} aria-hidden />}>
          <p className="text-xs font-semibold">திருப்பியதற்கான காரணம் · Reason for return</p>
          <p className="whitespace-pre-wrap" lang="ta">
            {app.returnReason}
          </p>
        </Alert>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">
          <Bi ta="பெறப்பட்ட ஆவணங்கள்" en="Documents received" inline />
        </legend>
        {notSubmitted.map((d) => (
          <label
            key={d}
            className="flex min-h-11 items-center gap-3 rounded-lg border border-line px-3 py-2 hover:bg-gray-50"
          >
            <input type="checkbox" name="documents" value={d} className="size-5 accent-brand-700" />
            <Bi ta={DOCS[d].ta} en={DOCS[d].en} />
          </label>
        ))}
      </fieldset>
      <Field label="குறிப்பு (விருப்பம்)" en="Note (optional)" htmlFor="note">
        <Textarea id="note" name="note" className="min-h-20" />
      </Field>
      <ButtonRow>
        <SubmitButton action="DOCS_RECEIVED" icon={<FileInput size={18} aria-hidden />}>
          ஆவணங்கள் பெறப்பட்டன <Small>Documents received</Small>
        </SubmitButton>
      </ButtonRow>
    </>
  )
}

// ---------- Step 2: VAO field verification ----------

function VaoFieldVerification({ app, setAi }: { app: PanelApp; setAi: SetAi }) {
  const [notes, setNotes] = useState('')
  const [income, setIncome] = useState('')
  const [summary, setSummary] = useState('')
  const observed = income ? Number(income.replace(/[,\s]/g, '')) : null
  const diff = incomeDifference(app.declaredIncome, observed)
  return (
    <>
      <StepIntro
        ta="வீட்டுக்குச் சென்று பார்த்ததை எளிய தமிழில் எழுதவும்: குடும்ப உறுப்பினர்கள், வருமான ஆதாரங்கள், நிலம், கால்நடை."
        en="Write what you saw on the visit in plain Tamil: family, income sources, land, livestock."
      />
      <Field
        label="கள ஆய்வுக் குறிப்பு"
        en="Field notes (Tamil)"
        htmlFor="note"
        hint="கைபேசி விசைப்பலகையின் குரல் தட்டச்சையும் பயன்படுத்தலாம் · You can use voice typing on your phone keyboard."
      >
        <Textarea
          id="note"
          name="note"
          required
          className="min-h-36"
          placeholder="எ.கா. மனைவி, இரண்டு மகன்கள். 2 ஏக்கர் நெல் சாகுபடி. ஆண்டு வருமானம் சுமார் ரூ.90,000."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          lang="ta"
        />
      </Field>
      <Field label="கண்டறிந்த ஆண்டு வருமானம் (₹)" en="Observed yearly income" htmlFor="observedIncome">
        <Input
          id="observedIncome"
          name="observedIncome"
          inputMode="numeric"
          required
          value={income}
          onChange={(e) => setIncome(e.target.value.replace(/[^\d,]/g, ''))}
          placeholder={`விண்ணப்பத்தில்: ${formatRupees(app.declaredIncome)}`}
        />
      </Field>
      {diff && (
        <IncomeDiffNote
          declared={app.declaredIncome}
          observed={observed!}
          flagged={diff.flagged}
          percent={diff.percent}
          direction={diff.direction}
        />
      )}
      <AiBox<FieldSummary>
        buttonLabel="குறிப்பைச் சுருக்கு"
        buttonEn="Summarise my notes"
        disabled={!notes.trim()}
        disabledHint="முதலில் குறிப்பை எழுதவும் · Write your notes first."
        request={() =>
          aiAssistAction({ applicationId: app.id, step: 'field', fieldNotes: notes, observedIncome: observed })
        }
        onUse={(r) => {
          setSummary(r.text)
          setAi({ text: r.text, source: r.source })
          if (!income && r.data?.observedIncome) setIncome(String(r.data.observedIncome))
        }}
        useLabel="சுருக்கத்தைச் சேர்"
      />
      <Field label="சுருக்கம் (திருத்தலாம்)" en="Summary for the RI (editable, optional)" htmlFor="finalText">
        <Textarea id="finalText" name="finalText" value={summary} onChange={(e) => setSummary(e.target.value)} />
      </Field>
      <ButtonRow>
        <SubmitButton action="FORWARD" icon={<Send size={18} aria-hidden />} disabled={!notes.trim() || !income}>
          பரிசீலனைக்கு அனுப்பு <Small>Forward to RI</Small>
        </SubmitButton>
      </ButtonRow>
    </>
  )
}

// ---------- Step 3: RI review ----------

function RiReview({ app, setAi }: { app: PanelApp; setAi: SetAi }) {
  const [rec, setRec] = useState<Recommendation | ''>('')
  const [remarks, setRemarks] = useState('')
  const [certified, setCertified] = useState(String(app.observedIncome ?? app.declaredIncome))
  return (
    <>
      <StepIntro
        ta="முழுக் கோப்பையும் பார்த்து உங்கள் பரிந்துரையை எழுதவும். இறுதி முடிவு வட்டாட்சியருடையது."
        en="Review the whole file and record your recommendation. The Tahsildar makes the final decision."
      />
      <AiBox<ReviewSuggestion>
        buttonLabel="கோப்புச் சுருக்கம் பெறு"
        buttonEn="Summarise file and suggest"
        request={() => aiAssistAction({ applicationId: app.id, step: 'review' })}
        onUse={(r) => {
          if (r.data) {
            setRec(r.data.recommendation)
            setCertified(String(r.data.certifiedIncome))
            setRemarks(r.data.reasons.join('\n'))
          } else setRemarks(r.text)
          setAi({ text: r.text, source: r.source })
        }}
        useLabel="பரிந்துரையைச் சேர்"
      />
      <RadioGroup
        name="recommendation"
        stack
        legend={{ ta: 'உங்கள் பரிந்துரை', en: 'Your recommendation' }}
        value={rec}
        onChange={(v) => setRec(v as Recommendation)}
        options={(['APPROVE', 'RETURN', 'REJECT'] as const).map((k) => ({ value: k, ...RECOMMENDATION_LABELS[k] }))}
      />
      <Field label="சான்றில் குறிப்பிட வேண்டிய ஆண்டு வருமானம் (₹)" en="Income to certify" htmlFor="certifiedIncome">
        <Input
          id="certifiedIncome"
          name="certifiedIncome"
          inputMode="numeric"
          required
          value={certified}
          onChange={(e) => setCertified(e.target.value.replace(/[^\d,]/g, ''))}
        />
      </Field>
      <Field label="குறிப்புரை" en="Remarks for the Tahsildar" htmlFor="note">
        <Textarea id="note" name="note" required value={remarks} onChange={(e) => setRemarks(e.target.value)} />
      </Field>
      <ButtonRow>
        <SubmitButton action="FORWARD" icon={<Send size={18} aria-hidden />} disabled={!rec || !remarks.trim()}>
          வட்டாட்சியருக்கு அனுப்பு <Small>Forward to Tahsildar</Small>
        </SubmitButton>
      </ButtonRow>
    </>
  )
}

// ---------- Step 4: Tahsildar decision ----------

type Decision = 'APPROVE' | 'REJECT' | 'RETURN'

const DECISIONS: Record<
  Decision,
  { ta: string; en: string; tone: 'green' | 'amber' | 'red'; variant: 'approve' | 'warn' | 'destructive' }
> = {
  APPROVE: { ta: 'ஒப்புதல்', en: 'Approve', tone: 'green', variant: 'approve' },
  RETURN: { ta: 'திருப்பி அனுப்பு', en: 'Return for documents', tone: 'amber', variant: 'warn' },
  REJECT: { ta: 'நிராகரி', en: 'Reject', tone: 'red', variant: 'destructive' },
}

const DECISION_BUTTON: Record<
  Decision,
  { icon: ReactNode; ta: string; en: string; confirmTa: string; confirmEn: string }
> = {
  APPROVE: {
    icon: <Check size={18} aria-hidden />,
    ta: 'ஒப்புதல் அளி',
    en: 'Approve and issue',
    confirmTa: 'உறுதி செய்து ஒப்புதல் அளி',
    confirmEn: 'Confirm approval',
  },
  RETURN: {
    icon: <Undo2 size={18} aria-hidden />,
    ta: 'திருப்பி அனுப்பு',
    en: 'Return',
    confirmTa: 'உறுதி செய்து திருப்பி அனுப்பு',
    confirmEn: 'Confirm return',
  },
  REJECT: {
    icon: <XCircle size={18} aria-hidden />,
    ta: 'நிராகரி',
    en: 'Reject',
    confirmTa: 'உறுதி செய்து நிராகரி',
    confirmEn: 'Confirm rejection',
  },
}

function TahsildarDecision({ app, setAi, formId, resetKey }: { app: PanelApp; setAi: SetAi } & Confirmable) {
  const initial = (['APPROVE', 'REJECT', 'RETURN'] as const).find((d) => d === app.riRecommendation) ?? 'APPROVE'
  const [decision, setDecision] = useState<Decision>(initial)
  const [reason, setReason] = useState('')
  const [letter, setLetter] = useState('')
  const [certified, setCertified] = useState(String(app.certifiedIncome ?? app.observedIncome ?? app.declaredIncome))
  const needsReason = decision !== 'APPROVE'
  const riRec = (['APPROVE', 'REJECT', 'RETURN'] as const).find((d) => d === app.riRecommendation)
  const differsFromRi = riRec !== undefined && riRec !== decision
  const btn = DECISION_BUTTON[decision]
  const d = DECISIONS[decision]
  const certifiedNumber = Number(certified.replace(/,/g, '')) || 0
  return (
    <>
      <StepIntro
        ta="முடிவைத் தேர்ந்தெடுத்து, விண்ணப்பதாரருக்கான கடிதத்தைச் சரிபார்த்து, உறுதி செய்யவும்."
        en="Choose your decision, check the letter to the applicant, then confirm. Only you can make this call."
      />
      <RadioGroup
        name="decision"
        legend={{ ta: 'உங்கள் முடிவு', en: 'Your decision' }}
        value={decision}
        onChange={(v) => {
          setDecision(v as Decision)
          setLetter('')
          setAi(null)
        }}
        options={(Object.keys(DECISIONS) as Decision[]).map((k) => ({
          value: k,
          ta: DECISIONS[k].ta,
          en: DECISIONS[k].en,
          hint: riRec === k ? 'RI பரிந்துரை · RI recommended' : undefined,
        }))}
      />
      {needsReason ? (
        <Field label="காரணம்" en="Reason (shown to the applicant)" htmlFor="note">
          <Textarea
            id="note"
            name="note"
            required
            className="min-h-20"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      ) : (
        <Field label="சான்றில் ஆண்டு வருமானம் (₹)" en="Yearly income on the certificate" htmlFor="certifiedIncome">
          <Input
            id="certifiedIncome"
            name="certifiedIncome"
            inputMode="numeric"
            required
            value={certified}
            onChange={(e) => setCertified(e.target.value.replace(/[^\d,]/g, ''))}
          />
        </Field>
      )}
      <AiBox
        buttonLabel="கடிதம் வரைவு"
        buttonEn="Draft letter"
        disabled={needsReason && !reason.trim()}
        disabledHint="முதலில் காரணத்தை எழுதவும் · Write the reason first."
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
        useLabel="கடிதத்தில் சேர்"
      />
      <Field label="விண்ணப்பதாரருக்கான கடிதம்" en="Letter to applicant (editable)" htmlFor="finalText">
        <Textarea
          id="finalText"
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
          variant={d.variant}
          icon={btn.icon}
          disabled={!letter.trim() || (needsReason ? !reason.trim() : !certifiedNumber)}
          label={
            <>
              {btn.ta} <Small>{btn.en}</Small>
            </>
          }
          title={<Bi ta="முடிவை உறுதி செய்யவும்" en="Confirm your decision" />}
          description={
            decision === 'RETURN' ? (
              <>
                <p lang="ta">கோப்பு ஆவணங்களுக்காக எழுத்தருக்குத் திரும்பும்.</p>
                <p className="text-xs">The file goes back to the clerk to collect documents from the citizen.</p>
              </>
            ) : (
              <>
                <p lang="ta">இது இறுதி முடிவு. பின்னர் மாற்ற முடியாது.</p>
                <p className="text-xs">This is the final decision and cannot be changed later.</p>
              </>
            )
          }
          confirmLabel={<ButtonText ta={btn.confirmTa} en={btn.confirmEn} />}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">முடிவு · Decision</span>
            <Badge tone={d.tone} className="text-sm">
              <span lang="ta">{d.ta}</span> · {d.en}
            </Badge>
            {decision === 'APPROVE' && (
              <span>
                <span lang="ta">சான்றில் வருமானம்</span>: <strong>{formatRupees(certifiedNumber)}</strong>
              </span>
            )}
          </div>
          {differsFromRi && (
            <Alert tone="amber" icon={<AlertTriangle size={18} aria-hidden />}>
              <p lang="ta">
                வருவாய் ஆய்வாளர் பரிந்துரை: <strong>{RECOMMENDATION_LABELS[riRec].ta}</strong>. உங்கள் முடிவு வேறுபடுகிறது.
              </p>
              <p className="text-xs">
                Your decision differs from the RI&apos;s recommendation ({DECISIONS[riRec].en}). This is allowed: you
                decide. Make sure the reason is clear in the letter.
              </p>
            </Alert>
          )}
          {needsReason && <DialogText label="காரணம்" en="Reason" text={reason} />}
          <DialogText label="விண்ணப்பதாரருக்கான கடிதம்" en="Letter to applicant" text={letter} tall />
        </ConfirmSubmit>
      </ButtonRow>
    </>
  )
}

// ---------- shared bits ----------

function StepIntro({ ta, en }: { ta: string; en: string }) {
  return (
    <div className="text-sm">
      <p lang="ta">{ta}</p>
      <p className="mt-0.5 text-xs text-muted">{en}</p>
    </div>
  )
}

// Tamil and English both visible on every screen size (used inside confirm dialogs).
function ButtonText({ ta, en }: { ta: string; en: string }) {
  return (
    <span className="flex flex-col items-center leading-tight">
      <span lang="ta">{ta}</span>
      <span className="text-xs font-normal opacity-80">{en}</span>
    </span>
  )
}

function Small({ children }: { children: ReactNode }) {
  return <span className="hidden text-xs font-normal opacity-80 sm:inline">· {children}</span>
}

function ButtonRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:flex-wrap">{children}</div>
}

// Large card-style radio options (shadcn/ui RadioGroup on Radix). The whole card is the label,
// so the touch target is the full card, and arrow keys move between options.
function RadioGroup({
  name,
  legend,
  value,
  onChange,
  options,
  stack = false,
}: {
  name: string
  legend: { ta: string; en: string }
  value: string
  onChange: (v: string) => void
  options: { value: string; ta: string; en: string; hint?: string }[]
  stack?: boolean
}) {
  const legendId = `${name}-legend`
  return (
    <div>
      <p id={legendId} className="mb-2 text-sm font-semibold">
        <Bi ta={legend.ta} en={legend.en} inline />
      </p>
      <RadioGroupRoot
        name={name}
        value={value}
        onValueChange={onChange}
        aria-labelledby={legendId}
        className={cn('grid grid-cols-1 gap-2', !stack && 'sm:grid-cols-3')}
      >
        {options.map((o) => {
          const id = `${name}-${o.value}`
          return (
            <label
              key={o.value}
              htmlFor={id}
              className={cn(
                'flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors',
                value === o.value
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-500'
                  : 'border-line bg-white hover:bg-gray-50',
              )}
            >
              <RadioGroupItem id={id} value={o.value} />
              <span className="flex min-w-0 flex-col">
                <Bi ta={o.ta} en={o.en} />
                {o.hint && <span className="mt-0.5 text-[11px] font-medium text-brand-700">{o.hint}</span>}
              </span>
            </label>
          )
        })}
      </RadioGroupRoot>
    </div>
  )
}

// Read-only copy of what the officer typed, shown inside a confirm dialog.
function DialogText({ label, en, text, tall = false }: { label: string; en: string; text: string; tall?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-semibold text-muted">
        <span lang="ta">{label}</span> · {en}
      </p>
      <p
        className={cn(
          'overflow-y-auto rounded-lg border border-line bg-surface p-3 break-words whitespace-pre-wrap',
          tall ? 'max-h-56' : 'max-h-32',
        )}
        lang="ta"
      >
        {text}
      </p>
    </div>
  )
}

export function IncomeDiffNote({
  declared,
  observed,
  flagged,
  percent,
  direction,
}: {
  declared: number
  observed: number
  flagged: boolean
  percent: number
  direction: 'higher' | 'lower' | 'same'
}) {
  if (!flagged)
    return (
      <Alert tone="green" icon={<CheckCircle2 size={18} aria-hidden />}>
        <p lang="ta">அறிவித்த வருமானத்துடன் ஒத்துப்போகிறது ({percent}% வேறுபாடு).</p>
        <p className="text-xs">Within 20% of the declared income.</p>
      </Alert>
    )
  return (
    <Alert tone="amber" icon={<AlertTriangle size={18} aria-hidden />}>
      <p lang="ta">
        கண்டறிந்த வருமானம் {formatRupees(observed)}, அறிவித்ததை ({formatRupees(declared)}) விட {percent}%{' '}
        {direction === 'higher' ? 'அதிகம்' : 'குறைவு'}.
      </p>
      <p className="text-xs">Differs from declared income by more than 20%. Note the reason in your field notes.</p>
    </Alert>
  )
}
