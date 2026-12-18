'use server'

import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { checkDocuments, checkNames } from '@/lib/documents'
import {
  docCheckAssist,
  fieldAssist,
  letterAssist,
  reviewAssist,
  type AiResult,
  type AssistOptions,
} from '@/lib/ai/assist'
import { estimateCostUsd } from '@/lib/ai/cost'
import { geminiConfigured, modelFor } from '@/lib/ai/gemini'
import { recentAiCalls, recordAiCall } from '@/lib/ai/usage'
import { aiLimitReached } from '@/lib/limits'
import { ownerOf } from '@/lib/workflow'

export type AiRequest =
  | { applicationId: string; step: 'doc' }
  | { applicationId: string; step: 'field'; fieldNotes: string; observedIncome?: number | null }
  | { applicationId: string; step: 'review' }
  | {
      applicationId: string
      step: 'letter'
      decision: 'APPROVE' | 'REJECT' | 'RETURN'
      reason: string
      certifiedIncome: number
    }

export type AiResponse = { ok: true; result: AiResult<unknown> } | { ok: false; error: string }

// AI help is only given to the officer who owns the current step, and only facts needed
// for that step are passed to the model (see src/lib/ai/assist.ts).
// Server actions are public endpoints: check the shape of the request before using it.
// Numbers that do not parse become empty, as before (the step's own data is used instead).
const id = z.string().min(1).max(64)
const AiRequestSchema = z.discriminatedUnion('step', [
  z.object({ applicationId: id, step: z.literal('doc') }),
  z.object({
    applicationId: id,
    step: z.literal('field'),
    fieldNotes: z.string(),
    observedIncome: z.number().nullable().optional().catch(null),
  }),
  z.object({ applicationId: id, step: z.literal('review') }),
  z.object({
    applicationId: id,
    step: z.literal('letter'),
    decision: z.enum(['APPROVE', 'REJECT', 'RETURN']),
    reason: z.string(),
    certifiedIncome: z.number().catch(0),
  }),
])

export async function aiAssistAction(input: AiRequest): Promise<AiResponse> {
  const parsed = AiRequestSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'தவறான கோரிக்கை (invalid request)' }
  const req: AiRequest = parsed.data
  // The user and the file are looked up together; only the fields the prompts need are read.
  const [user, app] = await Promise.all([getCurrentUser(), loadApplication(req.applicationId)])
  if (!user) return { ok: false, error: 'மீண்டும் உள்நுழையவும் (please log in again)' }
  if (!app) return { ok: false, error: 'விண்ணப்பம் கிடைக்கவில்லை (not found)' }
  if (ownerOf(app.status) !== user.role) return { ok: false, error: 'இந்த நிலையில் உங்கள் பணி இல்லை (not your step)' }

  // Per-user AI rate limit (src/lib/limits.ts). Over the limit the officer still gets the
  // rule-based suggestion. Only checked when a model key is set: rules cost nothing.
  const opts: AssistOptions =
    geminiConfigured() && aiLimitReached(await recentAiCalls(user.id)) ? { rulesOnly: 'rate-limit' } : {}

  const started = Date.now()
  const result = await runStep(req, app, opts)

  // Usage tracking, written after the response (src/lib/ai/usage.ts).
  const { meta, ...shown } = result
  const inputTokens = meta?.inputTokens ?? 0
  const outputTokens = meta?.outputTokens ?? 0
  recordAiCall({
    feature: req.step,
    model: result.source === 'gemini' ? (meta?.model ?? modelFor(req.step)) : null,
    source: meta?.cached ? 'cache' : result.source,
    fallbackReason: result.fallbackReason ?? null,
    error: meta?.error ?? null,
    latencyMs: Date.now() - started,
    inputTokens,
    outputTokens,
    costUsd: estimateCostUsd(inputTokens, outputTokens),
    userId: user.id,
    role: user.role,
    applicationId: req.applicationId,
  })
  // Usage details stay on the server.
  return { ok: true, result: shown }
}

type AppForAi = NonNullable<Awaited<ReturnType<typeof loadApplication>>>

function loadApplication(id: string) {
  return prisma.application.findUnique({
    where: { id },
    select: {
      status: true,
      refNo: true,
      applicantNameTa: true,
      applicantName: true,
      nameOnAadhaar: true,
      nameOnRationCard: true,
      incomeType: true,
      documents: true,
      declaredIncome: true,
      observedIncome: true,
      certifiedIncome: true,
      fieldNotes: true,
      purpose: true,
    },
  })
}

function runStep(req: AiRequest, app: AppForAi, opts: AssistOptions): Promise<AiResult<unknown>> {
  const docs = checkDocuments(app.incomeType, app.documents)
  const names = checkNames(app)

  switch (req.step) {
    case 'doc':
      return docCheckAssist(
        {
          incomeType: app.incomeType,
          missing: docs.missing,
          names: names.checks.map((c) => ({ documentTa: c.ta, result: c.result })),
        },
        opts,
      )
    case 'field':
      return fieldAssist(
        {
          incomeType: app.incomeType,
          declaredIncome: app.declaredIncome,
          fieldNotes: req.fieldNotes.slice(0, 4000),
          observedIncome: req.observedIncome,
        },
        opts,
      )
    case 'review':
      return reviewAssist(
        {
          incomeType: app.incomeType,
          declaredIncome: app.declaredIncome,
          observedIncome: app.observedIncome,
          missing: docs.missing,
          nameWorst: names.worst,
          fieldNotes: app.fieldNotes,
          purpose: app.purpose,
        },
        opts,
      )
    case 'letter':
      return letterAssist(
        {
          decision: req.decision,
          refNo: app.refNo,
          certifiedIncome: req.certifiedIncome || app.certifiedIncome || app.observedIncome || app.declaredIncome,
          reason: req.reason.slice(0, 1000),
          purpose: app.purpose,
        },
        app.applicantNameTa,
        opts,
      )
  }
}
