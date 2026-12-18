import 'server-only'
import { after } from 'next/server'
import { prisma } from '../db'
import { AI_LIMIT } from '../limits'
import type { AiFeature } from './gemini'

export type AiCallRecord = {
  feature: AiFeature
  model: string | null
  source: 'gemini' | 'cache' | 'rules'
  fallbackReason: string | null
  error: string | null
  latencyMs: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  userId: string | null
  role: string | null
  applicationId: string | null
}

// Fire and forget: the row is written after the response is sent (Next.js `after`), and a
// failed write is only logged. Tracking can never slow down or break an AI suggestion.
export function recordAiCall(row: AiCallRecord): void {
  const write = () =>
    prisma.aiCall.create({ data: row }).catch((err: unknown) => {
      console.warn('[ai-usage] not recorded:', err instanceof Error ? err.name : 'error')
    })
  try {
    after(write)
  } catch {
    void write()
  }
}

// Model requests by this user in the rate-limit window. Rule-only answers (no key, or already
// rate limited) are free and are not counted; cache hits and failed model calls are.
export async function recentAiCalls(userId: string, now = new Date()): Promise<number> {
  return prisma.aiCall.count({
    where: {
      userId,
      createdAt: { gte: new Date(now.getTime() - AI_LIMIT.windowMs) },
      OR: [{ source: { in: ['gemini', 'cache'] } }, { fallbackReason: 'ai-error' }],
    },
  })
}
