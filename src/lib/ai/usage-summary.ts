// Turns grouped AiCall rows into the "AI usage" numbers on the Tahsildar's All page.
// Plain function so it can be unit tested without a database.
import type { AiFeature } from './gemini'

export type UsageGroup = {
  feature: string
  source: string
  _count: { _all: number }
  _sum: { latencyMs: number | null; inputTokens: number | null; outputTokens: number | null; costUsd: number | null }
}

export type UsageLine = {
  calls: number
  cachePct: number | null
  fallbackPct: number | null
  avgLatencyMs: number | null
  tokens: number
  costUsd: number
}

export const AI_FEATURES: AiFeature[] = ['doc', 'field', 'review', 'letter']

function line(groups: UsageGroup[]): UsageLine {
  const calls = groups.reduce((a, g) => a + g._count._all, 0)
  const count = (source: string) => groups.filter((g) => g.source === source).reduce((a, g) => a + g._count._all, 0)
  const sum = (k: keyof UsageGroup['_sum']) => groups.reduce((a, g) => a + (g._sum[k] ?? 0), 0)
  const pct = (n: number) => (calls ? Math.round((n / calls) * 100) : null)
  return {
    calls,
    cachePct: pct(count('cache')),
    fallbackPct: pct(count('rules')),
    avgLatencyMs: calls ? Math.round(sum('latencyMs') / calls) : null,
    tokens: sum('inputTokens') + sum('outputTokens'),
    costUsd: sum('costUsd'),
  }
}

export function summariseUsage(groups: UsageGroup[]) {
  return {
    total: line(groups),
    byFeature: AI_FEATURES.map((feature) => ({ feature, ...line(groups.filter((g) => g.feature === feature)) })),
  }
}
export type AiUsage = ReturnType<typeof summariseUsage>

// "$0.0042". Costs per call are tiny, so show enough digits to be useful.
export function formatUsd(n: number): string {
  if (n === 0) return '$0'
  if (n < 0.01) return `$${n.toPrecision(2)}`
  return `$${n.toFixed(2)}`
}
