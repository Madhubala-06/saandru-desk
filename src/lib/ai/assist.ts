// AI help for each workflow step.
// Every function tries Gemini first (if a key is set) and falls back to rule-based output,
// so the app works fully without AI. The result always says which source was used.
// Only the facts needed for the task are sent: no Aadhaar numbers, phone numbers or applicant names.

import { callGeminiDetailed, errorKind, geminiConfigured, parseJson, redactPII, type AiFeature } from './gemini'
import type { DocCheckItem, IncomeType, NameMatch } from '../documents'
import { extractYearlyIncome, incomeDifference } from '../income'
import { INCOME_TYPE_LABELS, RECOMMENDATION_LABELS } from '../labels'
import type { Recommendation } from '../workflow'

export type AiSource = 'gemini' | 'rules'
// Why rules were used instead of the model: no key set, the model call failed, or the user hit
// the AI rate limit (see src/lib/limits.ts).
export type FallbackReason = 'no-key' | 'ai-error' | 'rate-limit'
// Server-side details for usage tracking and evaluation. Stripped before the result reaches the browser.
export type AiMeta = {
  model?: string
  cached?: boolean
  inputTokens?: number
  outputTokens?: number
  attempts?: number
  error?: string
}
export type AiResult<T = undefined> = {
  source: AiSource
  text: string
  data?: T
  fallbackReason?: FallbackReason
  meta?: AiMeta
}
// Options for every assist function. `rulesOnly` skips the model (used by the rate limit).
export type AssistOptions = { rulesOnly?: FallbackReason }

const STYLE =
  'நீங்கள் தமிழ்நாடு வட்ட அலுவலக ஊழியர்களுக்கு உதவும் உதவியாளர். எளிய, மரியாதையான தமிழில் சுருக்கமாக எழுதுங்கள். ' +
  'கற்பனையான தகவல்களைச் சேர்க்க வேண்டாம். உங்கள் பதில் ஒரு பரிந்துரை மட்டுமே; அதை உரையில் குறிப்பிட வேண்டாம்.'

async function withFallback<T>(
  run: () => Promise<AiResult<T>>,
  rules: () => AiResult<T>,
  opts?: AssistOptions,
): Promise<AiResult<T>> {
  if (opts?.rulesOnly) return { ...rules(), fallbackReason: opts.rulesOnly }
  if (!geminiConfigured()) return { ...rules(), fallbackReason: 'no-key' }
  try {
    return await run()
  } catch (err) {
    console.warn('[ai] falling back to rules:', err instanceof Error ? err.message : err)
    return { ...rules(), fallbackReason: 'ai-error', meta: { error: errorKind(err) } }
  }
}

// Calls the model and keeps the usage details next to the text.
async function ask(feature: AiFeature, prompt: string, json = false): Promise<{ text: string; meta: AiMeta }> {
  const r = await callGeminiDetailed(prompt, { json, feature })
  return {
    text: r.text,
    meta: {
      model: r.model,
      cached: r.cached,
      inputTokens: r.inputTokens,
      outputTokens: r.outputTokens,
      attempts: r.attempts,
    },
  }
}

const rupees = (n: number) => `ரூ.${n.toLocaleString('en-IN')}`

// ---------- Step 1: document check ----------

export type DocAssistInput = {
  incomeType: IncomeType
  missing: DocCheckItem[]
  names: { documentTa: string; result: NameMatch }[]
}

export function docCheckRules(input: DocAssistInput): AiResult {
  const lines: string[] = []
  const mismatched = input.names.filter((n) => n.result === 'mismatch')
  const minor = input.names.filter((n) => n.result === 'minor')
  if (input.missing.length === 0 && mismatched.length === 0) {
    lines.push('தேவையான அனைத்து ஆவணங்களும் உள்ளன.')
    if (minor.length) {
      lines.push(
        `${minor.map((n) => n.documentTa).join(', ')} இல் பெயரின் எழுத்துக்கூட்டலில் சிறு வேறுபாடு உள்ளது. அதே நபர் என உறுதி செய்து கள ஆய்வுக்கு அனுப்பலாம்.`,
      )
    } else {
      lines.push('கள ஆய்வுக்காக கிராம நிர்வாக அலுவலருக்கு அனுப்பலாம்.')
    }
    return { source: 'rules', text: lines.join('\n') }
  }
  lines.push('வணக்கம். உங்கள் வருமானச் சான்றிதழ் விண்ணப்பத்தைத் தொடர கீழ்க்கண்டவை தேவை:')
  input.missing.forEach((m) => lines.push(`• ${m.ta} பதிவேற்றவும்.`))
  mismatched.forEach((n) =>
    lines.push(
      `• விண்ணப்பத்தில் உள்ள பெயரும் ${n.documentTa} இல் உள்ள பெயரும் ஒன்றாக இல்லை. சரியான பெயருடன் ஆவணத்தைச் சமர்ப்பிக்கவும் அல்லது பெயரைத் திருத்தவும்.`,
    ),
  )
  lines.push('அருகிலுள்ள இ-சேவை மையத்தில் இவற்றைச் சமர்ப்பிக்கலாம். நன்றி.')
  return { source: 'rules', text: lines.join('\n') }
}

// The exact prompt sent to the model. Only the income type, the names of missing documents and
// the match result per document: no applicant name, Aadhaar or phone number.
export function docCheckPrompt(input: DocAssistInput): string {
  return `${STYLE}
வருமானச் சான்றிதழ் (REV-103) விண்ணப்பம். வருமான வகை: ${INCOME_TYPE_LABELS[input.incomeType].ta}.
விடுபட்ட ஆவணங்கள்: ${input.missing.map((m) => m.ta).join(', ') || 'இல்லை'}.
பெயர் ஒப்பீடு: ${input.names.map((n) => `${n.documentTa}: ${n.result === 'match' ? 'பொருந்துகிறது' : n.result === 'minor' ? 'சிறு எழுத்து வேறுபாடு' : 'பொருந்தவில்லை'}`).join('; ')}.
பணி: விடுபட்டவை அல்லது பெயர் பொருந்தாமை இருந்தால், விண்ணப்பதாரரிடம் நேரடியாகப் பேசுவது போல ("நீங்கள்" என்று) 3-5 வரிகளில் ஒரு எளிய தமிழ்ச் செய்தி எழுதுங்கள்: என்ன தேவை, எங்கே சமர்ப்பிப்பது (அருகிலுள்ள இ-சேவை மையம்). அலுவலருக்கான அறிவுரைகளைச் சேர்க்க வேண்டாம். எல்லாம் சரியாக இருந்தால், எழுத்தருக்கு "கள ஆய்வுக்கு அனுப்பலாம்" என்று 1-2 வரிகளில் சொல்லுங்கள். பெயர்கள் அல்லது எண்களைக் கற்பனை செய்ய வேண்டாம்.`
}

export async function docCheckAssist(input: DocAssistInput, opts?: AssistOptions): Promise<AiResult> {
  return withFallback(
    async () => {
      const r = await ask('doc', docCheckPrompt(input))
      return { source: 'gemini', text: r.text, meta: r.meta }
    },
    () => docCheckRules(input),
    opts,
  )
}

// ---------- Step 2: field verification summary ----------

export type FieldSummary = {
  familyMembers: string[]
  incomeSources: string[]
  observedIncome: number | null
  summary: string
}
export type FieldAssistInput = {
  incomeType: IncomeType
  declaredIncome: number
  fieldNotes: string
  observedIncome?: number | null
}

const FAMILY_WORDS: [RegExp, string][] = [
  [/மனைவி/, 'மனைவி'],
  [/கணவர்|கணவன்/, 'கணவர்'],
  [/மகன்கள்|மகன்/, 'மகன்'],
  [/மகள்கள்|மகள்/, 'மகள்'],
  [/தாய்|அம்மா/, 'தாய்'],
  [/தந்தை|அப்பா/, 'தந்தை'],
]

const INCOME_WORDS: [RegExp, string][] = [
  [/விவசாய|நெல்|வாழை|தென்னை|கடலை|சாகுபடி/, 'விவசாயம்'],
  [/கூலி|தினக்கூலி|100 நாள்|MGNREGA/i, 'கூலி வேலை'],
  [/சம்பளம்|ஊதியம்|நிறுவன|பணிபுரி/, 'மாத ஊதியம்'],
  [/கடை|வியாபார|தொழில்|தையல்/, 'கடை / சுயதொழில்'],
  [/மாடு|பசு|ஆடு|கால்நடை|பால்/, 'கால்நடை / பால்'],
  [/ஓய்வூதிய|பென்ஷன்/, 'ஓய்வூதியம்'],
]

function formatFieldSummary(s: FieldSummary, declared: number): string {
  const lines = [
    `குடும்ப உறுப்பினர்கள்: ${s.familyMembers.length ? s.familyMembers.join(', ') : 'குறிப்பில் இல்லை'}`,
    `வருமான ஆதாரங்கள்: ${s.incomeSources.length ? s.incomeSources.join(', ') : 'குறிப்பில் இல்லை'}`,
    `கண்டறிந்த ஆண்டு வருமானம்: ${s.observedIncome ? rupees(s.observedIncome) : 'குறிப்பில் இல்லை'} (விண்ணப்பத்தில்: ${rupees(declared)})`,
  ]
  if (s.summary) lines.push(`சுருக்கம்: ${s.summary}`)
  return lines.join('\n')
}

export function fieldRules(input: FieldAssistInput): AiResult<FieldSummary> {
  const notes = input.fieldNotes
  const familyMembers = FAMILY_WORDS.filter(([re]) => re.test(notes)).map(([, label]) => label)
  const incomeSources = INCOME_WORDS.filter(([re]) => re.test(notes)).map(([, label]) => label)
  // Aadhaar and phone numbers are removed first so they are never read as an income figure.
  const observedIncome = input.observedIncome ?? extractYearlyIncome(redactPII(notes))
  const data: FieldSummary = { familyMembers, incomeSources, observedIncome, summary: '' }
  return { source: 'rules', text: formatFieldSummary(data, input.declaredIncome), data }
}

// Field notes are scrubbed of Aadhaar and phone numbers before they are sent.
export function fieldPrompt(input: FieldAssistInput): string {
  return `${STYLE}
கிராம நிர்வாக அலுவலரின் கள ஆய்வுக் குறிப்பு கீழே உள்ளது. விண்ணப்பதாரர் அறிவித்த ஆண்டு வருமானம்: ${rupees(input.declaredIncome)}.
குறிப்பு:
"""${redactPII(input.fieldNotes)}"""
இதை JSON ஆக மட்டும் தாருங்கள்: {"familyMembers": [உறவுமுறை மட்டும், எ.கா. "மனைவி", "மகன் (படிப்பு)"], "incomeSources": [தமிழில் சுருக்கமாக], "observedIncome": குறிப்பில் உள்ள மொத்த ஆண்டு வருமானம் எண்ணாக (மாத வருமானம் என்றால் ×12) அல்லது null, "summary": "ஒரு வரி சுருக்கம்"}. குறிப்பில் இல்லாததைச் சேர்க்க வேண்டாம்.`
}

export async function fieldAssist(input: FieldAssistInput, opts?: AssistOptions): Promise<AiResult<FieldSummary>> {
  if (!input.fieldNotes.trim()) return fieldRules(input)
  return withFallback(
    async () => {
      const r = await ask('field', fieldPrompt(input), true)
      const data = parseJson<FieldSummary>(r.text)
      const clean: FieldSummary = {
        familyMembers: Array.isArray(data.familyMembers) ? data.familyMembers.map(String) : [],
        incomeSources: Array.isArray(data.incomeSources) ? data.incomeSources.map(String) : [],
        observedIncome: typeof data.observedIncome === 'number' ? Math.round(data.observedIncome) : null,
        summary: typeof data.summary === 'string' ? data.summary : '',
      }
      // The officer's own figure always wins. If the AI reads a different figure from the notes, show it as a check.
      const aiEstimate = clean.observedIncome
      if (input.observedIncome) clean.observedIncome = input.observedIncome
      let text = formatFieldSummary(clean, input.declaredIncome)
      if (
        input.observedIncome &&
        aiEstimate &&
        Math.abs(aiEstimate - input.observedIncome) / input.observedIncome > 0.1
      ) {
        text += `\nகவனிக்க: குறிப்பின்படி AI கணக்கிட்ட வருமானம் ${rupees(aiEstimate)}. நீங்கள் உள்ளிட்ட தொகையைச் சரிபார்க்கவும்.`
      }
      return { source: 'gemini', text, data: clean, meta: r.meta }
    },
    () => fieldRules(input),
    opts,
  )
}

// ---------- Step 3: RI review ----------

export type ReviewInput = {
  incomeType: IncomeType
  declaredIncome: number
  observedIncome: number | null
  missing: DocCheckItem[]
  nameWorst: NameMatch
  fieldNotes: string | null
  purpose: string
}
export type ReviewSuggestion = { recommendation: Recommendation; reasons: string[]; certifiedIncome: number }

export function formatReview(s: ReviewSuggestion): string {
  return [
    `பரிந்துரை: ${RECOMMENDATION_LABELS[s.recommendation].ta}`,
    `சான்றில் குறிப்பிட வேண்டிய ஆண்டு வருமானம்: ${rupees(s.certifiedIncome)}`,
    'காரணங்கள்:',
    ...s.reasons.map((r) => `• ${r}`),
  ].join('\n')
}

export function reviewRules(input: ReviewInput): AiResult<ReviewSuggestion> {
  const reasons: string[] = []
  const diff = incomeDifference(input.declaredIncome, input.observedIncome)
  const certifiedIncome = input.observedIncome ?? input.declaredIncome
  let recommendation: Recommendation = 'APPROVE'
  const notResident = /வசிக்கவில்லை|குடியிருக்கவில்லை|இங்கு இல்லை/.test(input.fieldNotes ?? '')

  if (notResident) {
    recommendation = 'REJECT'
    reasons.push('கள ஆய்வில் விண்ணப்பதாரர் இந்த முகவரியில் வசிக்கவில்லை எனக் குறிப்பிடப்பட்டுள்ளது.')
  } else if (input.missing.length) {
    recommendation = 'RETURN'
    reasons.push(`விடுபட்ட ஆவணங்கள்: ${input.missing.map((m) => m.ta).join(', ')}.`)
  } else if (input.nameWorst === 'mismatch') {
    recommendation = 'RETURN'
    reasons.push('ஆதார் / குடும்ப அட்டையில் உள்ள பெயர் விண்ணப்பப் பெயருடன் பொருந்தவில்லை.')
  } else {
    reasons.push('தேவையான ஆவணங்கள் அனைத்தும் உள்ளன, பெயர் பொருந்துகிறது.')
  }

  if (diff?.flagged) {
    reasons.push(
      `கள ஆய்வில் கண்ட வருமானம் அறிவித்ததை விட ${diff.percent}% ${diff.direction === 'higher' ? 'அதிகம்' : 'குறைவு'}. சான்றில் சரிபார்க்கப்பட்ட வருமானம் ${rupees(certifiedIncome)} குறிப்பிடலாம்.`,
    )
  } else if (input.observedIncome !== null) {
    reasons.push(`கள ஆய்வு வருமானம் (${rupees(input.observedIncome)}) அறிவித்ததுடன் ஒத்துப்போகிறது.`)
  }
  const data = { recommendation, reasons, certifiedIncome }
  return { source: 'rules', text: formatReview(data), data }
}

export function reviewPrompt(input: ReviewInput): string {
  const diff = incomeDifference(input.declaredIncome, input.observedIncome)
  return `${STYLE}
வருவாய் ஆய்வாளருக்காக வருமானச் சான்றிதழ் கோப்பைச் சுருக்கி ஒரு பரிந்துரை தாருங்கள் (இது பரிந்துரை மட்டுமே).
உண்மைகள்:
- வருமான வகை: ${INCOME_TYPE_LABELS[input.incomeType].ta}; நோக்கம்: ${input.purpose}
- அறிவித்த ஆண்டு வருமானம்: ${rupees(input.declaredIncome)}; கள ஆய்வு வருமானம்: ${input.observedIncome ? rupees(input.observedIncome) : 'இல்லை'}${diff?.flagged ? ` (வேறுபாடு ${diff.percent}%)` : ''}
- விடுபட்ட ஆவணங்கள்: ${input.missing.map((m) => m.ta).join(', ') || 'இல்லை'}
- பெயர் ஒப்பீடு: ${input.nameWorst === 'match' ? 'பொருந்துகிறது' : input.nameWorst === 'minor' ? 'சிறு எழுத்து வேறுபாடு' : 'பொருந்தவில்லை'}
- VAO குறிப்பு: """${redactPII(input.fieldNotes ?? '')}"""
விதிகள்: வருமானத் தொகையைப் பொறுத்து நிராகரிக்க வேண்டாம்; சான்றில் சரிபார்க்கப்பட்ட வருமானம் குறிப்பிடப்படும். ஆவணம் விடுபட்டால் அல்லது பெயர் பொருந்தாவிட்டால் RETURN. விண்ணப்பதாரர் அங்கு வசிக்கவில்லை அல்லது தகவல் பொய் என்றால் மட்டும் REJECT.
JSON மட்டும்: {"recommendation": "APPROVE" | "REJECT" | "RETURN", "reasons": ["2-4 சுருக்கமான தமிழ்க் காரணங்கள்"], "certifiedIncome": எண்}`
}

export async function reviewAssist(input: ReviewInput, opts?: AssistOptions): Promise<AiResult<ReviewSuggestion>> {
  return withFallback(
    async () => {
      const r = await ask('review', reviewPrompt(input), true)
      const data = parseJson<ReviewSuggestion>(r.text)
      const rec: Recommendation = ['APPROVE', 'REJECT', 'RETURN'].includes(data.recommendation)
        ? data.recommendation
        : 'APPROVE'
      const clean: ReviewSuggestion = {
        recommendation: rec,
        reasons: Array.isArray(data.reasons) ? data.reasons.map(String).slice(0, 5) : [],
        certifiedIncome:
          typeof data.certifiedIncome === 'number' && data.certifiedIncome > 0
            ? Math.round(data.certifiedIncome)
            : (input.observedIncome ?? input.declaredIncome),
      }
      return { source: 'gemini', text: formatReview(clean), data: clean, meta: r.meta }
    },
    () => reviewRules(input),
    opts,
  )
}

// ---------- Step 4: letter to the applicant ----------

// The officer's reason as one sentence ending in a full stop (no ".." when they typed one).
const sentence = (reason: string) => `${reason.trim().replace(/[.।\s]+$/u, '') || '[காரணம்]'}.`

export type LetterInput = {
  decision: 'APPROVE' | 'REJECT' | 'RETURN'
  refNo: string
  certifiedIncome: number
  reason: string
  purpose: string
}

const NAME_PLACEHOLDER = '{{NAME}}'

export function letterRules(input: LetterInput): AiResult {
  const head = `அன்புள்ள ${NAME_PLACEHOLDER},\n\nதங்கள் வருமானச் சான்றிதழ் விண்ணப்பம் (எண்: ${input.refNo}) தொடர்பாக,`
  let body: string
  if (input.decision === 'APPROVE') {
    body = `தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ${rupees(input.certifiedIncome)} எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. ${input.purpose} நோக்கத்திற்காக இ-சேவை இணையதளத்தில் சான்றிதழைப் பதிவிறக்கம் செய்யலாம்.`
  } else if (input.decision === 'RETURN') {
    body = `கீழ்க்கண்ட காரணத்தால் விண்ணப்பம் திருப்பி அனுப்பப்படுகிறது: ${sentence(input.reason)} தேவையான ஆவணங்களை இ-சேவை மையத்தில் சமர்ப்பித்தால் விண்ணப்பம் மீண்டும் பரிசீலிக்கப்படும்.`
  } else {
    body = `கீழ்க்கண்ட காரணத்தால் விண்ணப்பம் நிராகரிக்கப்படுகிறது: ${sentence(input.reason)} இதில் மறுப்பு இருப்பின் வட்டாட்சியர் அலுவலகத்தை அணுகலாம்.`
  }
  return { source: 'rules', text: `${head}\n${body}\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.` }
}

// The applicant's name is never sent: the model writes a placeholder that is filled in on the
// server. The officer's reason is scrubbed of Aadhaar and phone numbers.
export function letterPrompt(input: LetterInput): string {
  const kind = input.decision === 'APPROVE' ? 'ஒப்புதல்' : input.decision === 'RETURN' ? 'திருப்பி அனுப்புதல்' : 'நிராகரிப்பு'
  return `${STYLE}
வட்டாட்சியர் சார்பாக விண்ணப்பதாரருக்கு ஒரு சுருக்கமான, மரியாதையான தமிழ்க் கடிதம் (5-7 வரிகள்) எழுதுங்கள்.
முடிவு: ${kind}. விண்ணப்ப எண்: ${input.refNo}. இது வருமானச் சான்றிதழ் (REV-103) விண்ணப்பம். சான்றிதழ் தேவைப்படும் நோக்கம்: ${input.purpose} (இது விண்ணப்பத்தின் வகை அல்ல; கடிதத்தில் "வருமானச் சான்றிதழ் விண்ணப்பம்" என்றே குறிப்பிடவும்).
${input.decision === 'APPROVE' ? `சரிபார்க்கப்பட்ட ஆண்டு வருமானம்: ${rupees(input.certifiedIncome)}. சான்றிதழை இ-சேவையில் பதிவிறக்கலாம் எனக் குறிப்பிடவும்.` : `காரணம்: ${redactPII(input.reason)}. அடுத்து என்ன செய்யலாம் எனக் குறிப்பிடவும்.`}
விண்ணப்பதாரர் பெயருக்குப் பதிலாக ${NAME_PLACEHOLDER} என்று மட்டும் எழுதுங்கள். "அன்புள்ள ${NAME_PLACEHOLDER}," எனத் தொடங்கி "வட்டாட்சியர், பாளையங்கோட்டை வட்டம்." என முடிக்கவும்.`
}

export async function letterAssist(
  input: LetterInput,
  applicantNameTa: string,
  opts?: AssistOptions,
): Promise<AiResult> {
  const result = await withFallback(
    async () => {
      const r = await ask('letter', letterPrompt(input))
      return { source: 'gemini', text: r.text, meta: r.meta }
    },
    () => letterRules(input),
    opts,
  )
  return { ...result, text: result.text.split(NAME_PLACEHOLDER).join(applicantNameTa) }
}
