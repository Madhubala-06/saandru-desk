import { describe, expect, it } from 'vitest'
import { AI_LIMIT, LOGIN_LIMIT, aiLimitReached, loginLock, type LoginAttemptRow } from '@/lib/limits'
import { formatUsd, summariseUsage } from '@/lib/ai/usage-summary'

const now = new Date('2026-12-18T10:00:00Z')
const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000)
const fail = (m: number): LoginAttemptRow => ({ success: false, createdAt: minsAgo(m) })
const ok = (m: number): LoginAttemptRow => ({ success: true, createdAt: minsAgo(m) })

describe('AI rate limit', () => {
  it('allows up to 30 model requests per 10 minutes', () => {
    expect(AI_LIMIT).toEqual({ max: 30, windowMs: 600_000 })
    expect(aiLimitReached(29)).toBe(false)
    expect(aiLimitReached(30)).toBe(true)
  })
})

describe('login throttle', () => {
  it('allows four failures', () => {
    expect(loginLock([fail(1), fail(2), fail(3), fail(4)], now).locked).toBe(false)
  })

  it('locks after five failures within 15 minutes, for 5 minutes after the last one', () => {
    const r = loginLock([fail(1), fail(2), fail(3), fail(4), fail(5)], now)
    expect(r.locked).toBe(true)
    expect(r.retryAfterMs).toBe(4 * 60_000)
  })

  it('unlocks 5 minutes after the last failure', () => {
    expect(loginLock([fail(6), fail(7), fail(8), fail(9), fail(10)], now).locked).toBe(false)
  })

  it('ignores failures older than 15 minutes', () => {
    expect(loginLock([fail(1), fail(2), fail(3), fail(4), fail(16)], now).locked).toBe(false)
  })

  it('a successful login resets the count', () => {
    expect(loginLock([fail(1), fail(2), ok(3), fail(4), fail(5), fail(6)], now).locked).toBe(false)
  })

  it('uses the configured limits', () => {
    expect(LOGIN_LIMIT).toEqual({ maxFailures: 5, windowMs: 900_000, lockMs: 300_000 })
  })
})

describe('AI usage summary', () => {
  const g = (feature: string, source: string, n: number, latency: number, tin: number, tout: number, cost: number) => ({
    feature,
    source,
    _count: { _all: n },
    _sum: { latencyMs: latency, inputTokens: tin, outputTokens: tout, costUsd: cost },
  })

  it('computes cache and fallback shares, average time, tokens and cost per feature', () => {
    const u = summariseUsage([
      g('review', 'gemini', 6, 12_000, 3000, 900, 0.00066),
      g('review', 'cache', 2, 10, 0, 0, 0),
      g('review', 'rules', 2, 4, 0, 0, 0),
      g('letter', 'gemini', 1, 1500, 400, 200, 0.00012),
    ])
    const review = u.byFeature.find((f) => f.feature === 'review')!
    expect(review).toMatchObject({ calls: 10, cachePct: 20, fallbackPct: 20, avgLatencyMs: 1201, tokens: 3900 })
    expect(u.byFeature.find((f) => f.feature === 'doc')).toMatchObject({ calls: 0, cachePct: null, avgLatencyMs: null })
    expect(u.total.calls).toBe(11)
    expect(u.total.costUsd).toBeCloseTo(0.00078)
  })

  it('formats small costs readably', () => {
    expect(formatUsd(0)).toBe('$0')
    expect(formatUsd(0.00078)).toBe('$0.00078')
    expect(formatUsd(1.234)).toBe('$1.23')
  })
})
