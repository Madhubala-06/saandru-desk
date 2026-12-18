import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { loadCases, runCase } from '../evals/lib'

// The golden set (evals/cases) run through the rule fallbacks. The rules must pass every check
// except the ones each case lists as a known rule gap, and those gaps must still be real (if the
// rules get better, move the check out of rulesKnownGaps).
describe('AI golden set, rule fallbacks', () => {
  const saved = process.env.GEMINI_API_KEY
  beforeEach(() => {
    delete process.env.GEMINI_API_KEY
  })
  afterEach(() => {
    process.env.GEMINI_API_KEY = saved
  })

  const cases = loadCases()

  it('has cases for all four features', () => {
    expect(cases.length).toBeGreaterThanOrEqual(16)
    for (const f of ['doc', 'field', 'review', 'letter']) expect(cases.filter((c) => c.feature === f).length).toBe(4)
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length)
  })

  it.each(cases.map((c) => [c.id, c] as const))('%s', async (_id, c) => {
    const r = await runCase(c)
    expect(r.source).toBe('rules')
    const unexpected = r.checks.filter((ch) => !ch.pass && !ch.knownGap)
    expect(unexpected, JSON.stringify(unexpected)).toEqual([])
    for (const gap of c.rulesKnownGaps ?? []) expect(r.checks.find((ch) => ch.name === gap)?.pass, gap).toBe(false)
  })
})
