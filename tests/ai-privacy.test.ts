import { afterEach, describe, expect, it, vi } from 'vitest'
import { docCheckAssist, docCheckPrompt, fieldPrompt, fieldRules, letterPrompt, reviewPrompt } from '@/lib/ai/assist'
import { estimateCostUsd } from '@/lib/ai/cost'
import { callGeminiDetailed, errorKind, modelFor, redactPII } from '@/lib/ai/gemini'
import { checkDocuments, checkNames } from '@/lib/documents'

const AADHAAR = '2345 6789 0123'
const PHONE = '9876543210'

describe('PII redaction', () => {
  it('removes Aadhaar-like and phone-like numbers in common formats', () => {
    for (const a of [AADHAAR, '2345-6789-0123', '234567890123']) expect(redactPII(`ஆதார் ${a}.`)).not.toMatch(/\d{4}/)
    expect(redactPII(`கைபேசி ${PHONE}`)).not.toContain(PHONE)
    expect(redactPII(`கைபேசி ${PHONE}`)).toContain('[எண் மறைக்கப்பட்டது]')
  })

  it('keeps rupee amounts, years and reference numbers', () => {
    const text = 'ஆண்டு வருமானம் ரூ.96,000. மாத சம்பளம் 12000. சிட்டா 2019. REV103/PLK/2026/00007'
    expect(redactPII(text)).toBe(text)
  })

  it('does not read a phone number in the notes as income (rule fallback)', () => {
    const r = fieldRules({
      incomeType: 'SELF_EMPLOYED',
      declaredIncome: 85000,
      fieldNotes: `கைபேசி ${PHONE}, ஆதார் ${AADHAAR}. மளிகைக் கடை. ஆண்டு வருமானம் ரூ.90,000.`,
    })
    expect(r.data?.observedIncome).toBe(90000)
  })
})

describe('prompt builders send no names or ID numbers', () => {
  const app = { applicantName: 'Ponnammal V', nameOnAadhaar: 'Ponnammal V', nameOnRationCard: 'Chellammal V' }
  const docs = checkDocuments('FARMER', ['PHOTO', 'AADHAAR'])
  const names = checkNames(app)

  it('document check prompt', () => {
    const p = docCheckPrompt({
      incomeType: 'FARMER',
      missing: docs.missing,
      names: names.checks.map((c) => ({ documentTa: c.ta, result: c.result })),
    })
    expect(p).not.toMatch(/Ponnammal|Chellammal/)
    expect(p).toContain('பொருந்தவில்லை')
  })

  it('field notes prompt', () => {
    const p = fieldPrompt({
      incomeType: 'FARMER',
      declaredIncome: 60000,
      fieldNotes: `கைபேசி ${PHONE}, ஆதார் ${AADHAAR}. நெல் விவசாயம்.`,
    })
    expect(p).not.toContain(PHONE)
    expect(p.replace(/\s/g, '')).not.toContain(AADHAAR.replace(/\s/g, ''))
    expect(p).toContain('நெல் விவசாயம்')
  })

  it('RI review prompt', () => {
    const p = reviewPrompt({
      incomeType: 'FARMER',
      declaredIncome: 60000,
      observedIncome: 96000,
      missing: docs.missing,
      nameWorst: names.worst,
      fieldNotes: `ஆதார் ${AADHAAR}`,
      purpose: 'கல்வி',
    })
    expect(p).not.toMatch(/Ponnammal|Chellammal|2345/)
  })

  it('letter prompt uses a placeholder and scrubs the reason', () => {
    const p = letterPrompt({
      decision: 'RETURN',
      refNo: 'REV103/PLK/2026/00014',
      certifiedIncome: 55000,
      reason: `பெயர் பொருந்தவில்லை. கைபேசி ${PHONE}`,
      purpose: 'கல்வி',
    })
    expect(p).toContain('{{NAME}}')
    expect(p).not.toContain(PHONE)
    expect(p).toContain('REV103/PLK/2026/00014')
  })
})

describe('model routing, usage and cost', () => {
  const saved = { ...process.env }
  afterEach(() => {
    process.env = { ...saved }
    vi.unstubAllGlobals()
  })

  it('routes each feature to its own model when set', () => {
    delete process.env.GEMINI_MODEL
    delete process.env.GEMINI_MODEL_REVIEW
    expect(modelFor('review')).toBe('gemini-3.5-flash-lite')
    process.env.GEMINI_MODEL = 'base-model'
    process.env.GEMINI_MODEL_REVIEW = 'strong-model'
    expect(modelFor('review')).toBe('strong-model')
    expect(modelFor('doc')).toBe('base-model')
  })

  it('reads token counts from usageMetadata and marks repeat prompts as cached', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'சரி' }] } }],
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 30, thoughtsTokenCount: 5 },
      }),
    })
    vi.stubGlobal('fetch', fetchSpy)
    const prompt = `usage-test-${Math.random()}`
    const first = await callGeminiDetailed(prompt, { feature: 'doc' })
    expect(first).toMatchObject({ text: 'சரி', cached: false, inputTokens: 120, outputTokens: 35, attempts: 1 })
    const second = await callGeminiDetailed(prompt, { feature: 'doc' })
    expect(second).toMatchObject({ text: 'சரி', cached: true, inputTokens: 0, outputTokens: 0 })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('estimates cost from per-1M-token prices, configurable by env', () => {
    delete process.env.AI_PRICE_INPUT_PER_M
    delete process.env.AI_PRICE_OUTPUT_PER_M
    expect(estimateCostUsd(1_000_000, 1_000_000)).toBeCloseTo(0.5)
    process.env.AI_PRICE_INPUT_PER_M = '1'
    process.env.AI_PRICE_OUTPUT_PER_M = '2'
    expect(estimateCostUsd(500_000, 250_000)).toBeCloseTo(1)
  })

  it('uses rules without calling the model when the user is rate limited', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const r = await docCheckAssist({ incomeType: 'DAILY_WAGE', missing: [], names: [] }, { rulesOnly: 'rate-limit' })
    expect(r).toMatchObject({ source: 'rules', fallbackReason: 'rate-limit' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('labels failures without leaking details', () => {
    expect(errorKind(new Error('Gemini HTTP 429'))).toBe('http-429')
    expect(errorKind(Object.assign(new Error('x'), { name: 'AbortError' }))).toBe('timeout')
    expect(errorKind(new SyntaxError('Unexpected token < in JSON'))).toBe('bad-json')
  })
})
