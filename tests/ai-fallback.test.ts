import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { docCheckAssist, fieldAssist, letterAssist, reviewAssist } from '@/lib/ai/assist'
import { redactPII } from '@/lib/ai/gemini'

describe('AI fallback', () => {
  const saved = process.env.GEMINI_API_KEY
  beforeEach(() => {
    delete process.env.GEMINI_API_KEY
  })
  afterEach(() => {
    process.env.GEMINI_API_KEY = saved
    vi.unstubAllGlobals()
  })

  it('uses rules for every step when no key is set, without calling the network', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const doc = await docCheckAssist({
      incomeType: 'FARMER',
      missing: [{ ta: 'நில உடைமை ஆவணம்', en: 'Land record', present: false }],
      names: [{ documentTa: 'ஆதார் அட்டை', result: 'match' }],
    })
    expect(doc.source).toBe('rules')
    expect(doc.fallbackReason).toBe('no-key')
    expect(doc.text).toContain('நில உடைமை ஆவணம்')

    const field = await fieldAssist({
      incomeType: 'FARMER',
      declaredIncome: 60000,
      fieldNotes: 'மனைவி, மகன் உள்ளனர். 2 ஏக்கர் நெல் விவசாயம். ஆண்டு வருமானம் ரூ.96,000',
    })
    expect(field.source).toBe('rules')
    expect(field.data?.observedIncome).toBe(96000)
    expect(field.data?.incomeSources).toContain('விவசாயம்')
    expect(field.data?.familyMembers).toEqual(['மனைவி', 'மகன்'])

    const review = await reviewAssist({
      incomeType: 'FARMER',
      declaredIncome: 60000,
      observedIncome: 96000,
      missing: [],
      nameWorst: 'match',
      fieldNotes: '',
      purpose: 'கல்வி உதவித்தொகை',
    })
    expect(review.source).toBe('rules')
    expect(review.data?.recommendation).toBe('APPROVE')
    expect(review.data?.certifiedIncome).toBe(96000)

    const letter = await letterAssist(
      { decision: 'APPROVE', refNo: 'REF1', certifiedIncome: 96000, reason: '', purpose: 'கல்வி' },
      'முருகன்',
    )
    expect(letter.source).toBe('rules')
    expect(letter.text).toContain('முருகன்')
    expect(letter.text).not.toContain('{{NAME}}')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('falls back to rules when the AI call fails', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const r = await reviewAssist({
      incomeType: 'SALARIED',
      declaredIncome: 100000,
      observedIncome: 100000,
      missing: [{ ta: 'வருமானச் சான்று', en: 'Income proof', present: false }],
      nameWorst: 'match',
      fieldNotes: null,
      purpose: 'x',
    })
    expect(r.source).toBe('rules')
    expect(r.fallbackReason).toBe('ai-error')
    expect(r.data?.recommendation).toBe('RETURN')
  })

  it('uses the AI answer when the call succeeds', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ candidates: [{ content: { parts: [{ text: 'அன்புள்ள {{NAME}}, சான்று வழங்கப்பட்டது.' }] } }] }),
      }),
    )
    const r = await letterAssist(
      { decision: 'APPROVE', refNo: 'R', certifiedIncome: 1, reason: '', purpose: 'x' },
      'செல்வி',
    )
    expect(r.source).toBe('gemini')
    expect(r.text).toBe('அன்புள்ள செல்வி, சான்று வழங்கப்பட்டது.')
  })

  it('redacts Aadhaar-like and phone numbers before sending', () => {
    expect(redactPII('ஆதார் 1234 5678 9012, போன் 9876543210')).not.toMatch(/\d{4}/)
  })
})
