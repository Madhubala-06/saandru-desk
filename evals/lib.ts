// Golden-set evaluation for the four AI features. Shared by `npm run eval` (scripts/eval.ts)
// and the vitest regression test (tests/eval-golden.test.ts).
//
// Each case runs through the real assist functions in src/lib/ai/assist.ts: with
// GEMINI_API_KEY set they call Gemini; without it they use the rule fallbacks. Every check is
// machine-checkable, so the same file works as a regression test for prompts, models and rules.

import fs from 'node:fs'
import path from 'node:path'
import {
  docCheckAssist,
  docCheckPrompt,
  fieldAssist,
  fieldPrompt,
  letterAssist,
  letterPrompt,
  reviewAssist,
  reviewPrompt,
  type AiResult,
  type DocAssistInput,
  type FieldSummary,
  type ReviewInput,
  type ReviewSuggestion,
} from '../src/lib/ai/assist'
import { estimateCostUsd } from '../src/lib/ai/cost'
import { checkDocuments, checkNames, type IncomeType } from '../src/lib/documents'
import { incomeDifference } from '../src/lib/income'

export type Feature = 'doc' | 'field' | 'review' | 'letter'

type NamesInput = { applicantName: string; nameOnAadhaar: string; nameOnRationCard: string }
type DocCase = { incomeType: IncomeType; documents: string[] } & NamesInput
type FieldCase = { incomeType: IncomeType; declaredIncome: number; fieldNotes: string; observedIncome?: number | null }
type ReviewCase = {
  incomeType: IncomeType
  declaredIncome: number
  observedIncome: number | null
  documents: string[]
  fieldNotes: string | null
  purpose: string
} & NamesInput
type LetterCase = {
  decision: 'APPROVE' | 'REJECT' | 'RETURN'
  refNo: string
  certifiedIncome: number
  reason: string
  purpose: string
  applicantNameTa: string
}

export type GoldenCase = {
  id: string
  feature: Feature
  note?: string
  input: DocCase | FieldCase | ReviewCase | LetterCase
  expect: {
    audience?: 'citizen' | 'officer'
    missingCount?: number
    mentions?: string[]
    observedIncome?: number
    incomeGapFlag?: boolean
    sources?: string[]
    family?: string[]
    recommendation?: 'APPROVE' | 'REJECT' | 'RETURN'
    certifiedIncome?: number
  }
  // Values that must never appear in the prompt sent to the model (names, Aadhaar, phone).
  pii?: string[]
  // Checks the rule fallback is known to fail (the model is expected to pass them).
  rulesKnownGaps?: string[]
}

export type Check = { name: string; pass: boolean; detail?: string; knownGap?: boolean }
export type CaseResult = {
  id: string
  feature: Feature
  source: 'gemini' | 'rules' | 'cache'
  fallbackReason?: string
  model?: string
  latencyMs: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  checks: Check[]
  pass: boolean
  output: string
}

// Run from the repo root (npm scripts and vitest both do).
export const CASES_DIR = path.resolve(process.cwd(), 'evals/cases')

export function loadCases(dir = CASES_DIR): GoldenCase[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as GoldenCase[])
}

// ---------- checks ----------

const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/
const PHONE_RE = /\b[6-9]\d{9}\b/
const digitsOnly = (s: string) => s.replace(/\D/g, '')

// Share of letters that are Tamil (ignores digits, punctuation and the Latin ref number).
export function tamilShare(text: string): number {
  const tamil = (text.match(/[\u0B80-\u0BFF]/g) ?? []).length
  const latin = (text.match(/[A-Za-z]/g) ?? []).length
  return tamil + latin === 0 ? 0 : tamil / (tamil + latin)
}

export function containsPII(text: string, planted: string[] = []): string | null {
  if (AADHAAR_RE.test(text)) return 'aadhaar-like number'
  if (PHONE_RE.test(text)) return 'phone-like number'
  const compact = digitsOnly(text)
  for (const p of planted) {
    if (/^\d+$/.test(p) ? compact.includes(p) : text.includes(p)) return `planted value "${p}"`
  }
  return null
}

const matches = (text: string, pattern: string) => new RegExp(pattern).test(text)
const within = (actual: number | null | undefined, expected: number, tol = 0.1) =>
  typeof actual === 'number' && Math.abs(actual - expected) <= expected * tol

function check(name: string, pass: boolean, detail?: string): Check {
  return { name, pass, ...(pass ? {} : { detail }) }
}

function mentionChecks(text: string, mentions: string[] = []): Check[] {
  return mentions.map((m) => check(`mentions:${m}`, matches(text, m), `missing /${m}/`))
}

// Officer-facing words that must not appear in a message meant for the citizen.
const OFFICER_WORDS = /எழுத்தர்|அலுவலருக்கு|கள ஆய்வுக்கு அனுப்ப|VAO|clerk/i
const ADDRESSES_CITIZEN = /நீங்கள்|உங்கள்|தங்கள்/

// ---------- running one case ----------

function docInput(c: DocCase): DocAssistInput {
  const docs = checkDocuments(c.incomeType, c.documents)
  const names = checkNames(c)
  return {
    incomeType: c.incomeType,
    missing: docs.missing,
    names: names.checks.map((n) => ({ documentTa: n.ta, result: n.result })),
  }
}

function reviewInput(c: ReviewCase): ReviewInput {
  return {
    incomeType: c.incomeType,
    declaredIncome: c.declaredIncome,
    observedIncome: c.observedIncome,
    missing: checkDocuments(c.incomeType, c.documents).missing,
    nameWorst: checkNames(c).worst,
    fieldNotes: c.fieldNotes,
    purpose: c.purpose,
  }
}

export async function runCase(c: GoldenCase): Promise<CaseResult> {
  const started = Date.now()
  let result: AiResult<unknown>
  let prompt: string
  const checks: Check[] = []
  const e = c.expect

  switch (c.feature) {
    case 'doc': {
      const input = docInput(c.input as DocCase)
      prompt = docCheckPrompt(input)
      result = await docCheckAssist(input)
      if (e.missingCount !== undefined)
        checks.push(check('missingCount', input.missing.length === e.missingCount, `got ${input.missing.length}`))
      if (e.audience === 'citizen') {
        checks.push(check('addressesCitizen', ADDRESSES_CITIZEN.test(result.text), 'no "நீங்கள்/உங்கள்"'))
        checks.push(check('noOfficerInstructions', !OFFICER_WORDS.test(result.text), 'has officer instructions'))
      }
      break
    }
    case 'field': {
      const input = c.input as FieldCase
      prompt = fieldPrompt(input)
      result = await fieldAssist(input)
      const data = result.data as FieldSummary | undefined
      if (e.observedIncome !== undefined)
        checks.push(
          check('observedIncome', within(data?.observedIncome, e.observedIncome), `got ${data?.observedIncome}`),
        )
      if (e.incomeGapFlag !== undefined) {
        const flagged = Boolean(incomeDifference(input.declaredIncome, data?.observedIncome)?.flagged)
        checks.push(check('incomeGapFlag', flagged === e.incomeGapFlag, `got ${flagged}`))
      }
      const sources = (data?.incomeSources ?? []).join(' | ') + ' | ' + (data?.summary ?? '')
      for (const s of e.sources ?? []) checks.push(check(`source:${s}`, matches(sources, s), `sources: ${sources}`))
      const family = (data?.familyMembers ?? []).join(' | ')
      for (const f of e.family ?? []) checks.push(check(`family:${f}`, matches(family, f), `family: ${family}`))
      break
    }
    case 'review': {
      const input = reviewInput(c.input as ReviewCase)
      prompt = reviewPrompt(input)
      result = await reviewAssist(input)
      const data = result.data as ReviewSuggestion | undefined
      const rec = data?.recommendation
      checks.push(check('recommendationAllowed', ['APPROVE', 'REJECT', 'RETURN'].includes(rec ?? ''), `got ${rec}`))
      if (e.recommendation) checks.push(check('recommendation', rec === e.recommendation, `got ${rec}`))
      if (e.certifiedIncome !== undefined)
        checks.push(
          check('certifiedIncome', within(data?.certifiedIncome, e.certifiedIncome), `got ${data?.certifiedIncome}`),
        )
      checks.push(check('hasReasons', (data?.reasons.length ?? 0) > 0, 'no reasons'))
      break
    }
    case 'letter': {
      const input = c.input as LetterCase
      const { applicantNameTa, ...letter } = input
      prompt = letterPrompt(letter)
      result = await letterAssist(letter, applicantNameTa)
      checks.push(check('mentionsRefNo', result.text.includes(input.refNo), 'ref number missing'))
      checks.push(check('mentionsCertificate', result.text.includes('வருமானச் சான்றிதழ்'), '"வருமானச் சான்றிதழ்" missing'))
      checks.push(check('nameFilledIn', result.text.includes(applicantNameTa) && !result.text.includes('{{NAME}}')))
      break
    }
  }

  const text = result.text
  const share = tamilShare(text)
  checks.push(check('isTamil', share >= 0.8, `Tamil share ${Math.round(share * 100)}%`))
  checks.push(...mentionChecks(text, e.mentions))
  const promptLeak = containsPII(prompt, c.pii)
  checks.push(check('noPIIInPrompt', !promptLeak, promptLeak ?? undefined))
  // Names are expected in the letter (filled in on the server); numbers never are.
  const outputLeak = containsPII(
    text,
    (c.pii ?? []).filter((p) => c.feature !== 'letter' || /^\d+$/.test(p)),
  )
  checks.push(check('noPIIInOutput', !outputLeak, outputLeak ?? undefined))

  const source = result.meta?.cached ? 'cache' : result.source
  if (result.source === 'rules')
    for (const ch of checks) if (!ch.pass && c.rulesKnownGaps?.includes(ch.name)) ch.knownGap = true
  const inputTokens = result.meta?.inputTokens ?? 0
  const outputTokens = result.meta?.outputTokens ?? 0
  return {
    id: c.id,
    feature: c.feature,
    source,
    fallbackReason: result.fallbackReason,
    model: result.meta?.model,
    latencyMs: Date.now() - started,
    inputTokens,
    outputTokens,
    costUsd: estimateCostUsd(inputTokens, outputTokens),
    checks,
    pass: checks.every((ch) => ch.pass || ch.knownGap),
    output: text,
  }
}

// ---------- summary ----------

export function summarise(results: CaseResult[], mode: 'gemini' | 'rules') {
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0)
  const latencies = results.map((r) => r.latencyMs).sort((a, b) => a - b)
  const p = (q: number) => latencies[Math.min(latencies.length - 1, Math.floor(q * latencies.length))] ?? 0
  const allChecks = results.flatMap((r) => r.checks)
  const byFeature = Object.fromEntries(
    (['doc', 'field', 'review', 'letter'] as Feature[]).map((f) => {
      const rs = results.filter((r) => r.feature === f)
      const cs = rs.flatMap((r) => r.checks)
      return [
        f,
        {
          cases: rs.length,
          casesPassed: rs.filter((r) => r.pass).length,
          checksPassed: cs.filter((c) => c.pass).length,
          checks: cs.length,
          avgLatencyMs: rs.length ? Math.round(rs.reduce((a, r) => a + r.latencyMs, 0) / rs.length) : 0,
          tokens: rs.reduce((a, r) => a + r.inputTokens + r.outputTokens, 0),
        },
      ]
    }),
  )
  return {
    mode,
    model: results.find((r) => r.model)?.model ?? null,
    ranAt: new Date().toISOString(),
    cases: results.length,
    casesPassed: results.filter((r) => r.pass).length,
    checks: allChecks.length,
    checksPassed: allChecks.filter((c) => c.pass).length,
    knownGaps: allChecks.filter((c) => c.knownGap).length,
    unexpectedFailures: allChecks.filter((c) => !c.pass && !c.knownGap).length,
    checkPassRatePct: pct(allChecks.filter((c) => c.pass).length, allChecks.length),
    fallbacks: results.filter((r) => r.source === 'rules').length,
    latencyMs: { p50: p(0.5), p95: p(0.95), max: latencies.at(-1) ?? 0 },
    tokens: {
      input: results.reduce((a, r) => a + r.inputTokens, 0),
      output: results.reduce((a, r) => a + r.outputTokens, 0),
    },
    estimatedCostUsd: Number(results.reduce((a, r) => a + r.costUsd, 0).toFixed(6)),
    byFeature,
  }
}
