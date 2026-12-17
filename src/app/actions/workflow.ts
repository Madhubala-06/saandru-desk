'use server'

import { redirect } from 'next/navigation'
import { revalidatePath, updateTag } from 'next/cache'
import { z } from 'zod'
import type { Prisma } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { formatReview } from '@/lib/ai/assist'
import { METRICS_TAG } from '@/lib/queries'
import { DOC_CODES } from '@/lib/documents'
import { normalizeNewlines } from '@/lib/word-diff'
import { dueDateFrom } from '@/lib/sla'
import { ACTIONS, checkTransition } from '@/lib/workflow'

export type ActionState = { error?: string }

// Line breaks arrive as CRLF from the browser; store LF like server-built text.
const optionalText = z
  .string()
  .trim()
  .max(4000)
  .optional()
  .transform((v) => (v ? normalizeNewlines(v) : undefined))

const optionalAmount = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? Number(v.replace(/[,\s₹]/g, '')) : undefined))
  .refine(
    (v) => v === undefined || (Number.isInteger(v) && v >= 0 && v <= 100_000_000),
    'தொகை சரியில்லை (invalid amount)',
  )

const Schema = z.object({
  applicationId: z.string().min(1),
  action: z.enum(ACTIONS),
  note: optionalText,
  aiSuggestion: optionalText,
  aiSource: z
    .enum(['gemini', 'rules'])
    .optional()
    .or(z.literal('').transform(() => undefined)),
  finalText: optionalText,
  observedIncome: optionalAmount,
  certifiedIncome: optionalAmount,
  recommendation: z
    .enum(['APPROVE', 'REJECT', 'RETURN'])
    .optional()
    .or(z.literal('').transform(() => undefined)),
  documents: z.array(z.enum(DOC_CODES as [string, ...string[]])).optional(),
})

// The single entry point for moving an application. Every rule is checked here on the server:
// who is logged in, whether their role owns the current step, whether the move is allowed,
// and whether the step's required fields are present.
export async function workflowAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = Schema.safeParse({
    applicationId: formData.get('applicationId'),
    action: formData.get('action'),
    note: formData.get('note') ?? undefined,
    aiSuggestion: formData.get('aiSuggestion') ?? undefined,
    aiSource: formData.get('aiSource') ?? undefined,
    finalText: formData.get('finalText') ?? undefined,
    observedIncome: formData.get('observedIncome') ?? undefined,
    certifiedIncome: formData.get('certifiedIncome') ?? undefined,
    recommendation: formData.get('recommendation') ?? undefined,
    documents: formData.has('documents') ? formData.getAll('documents') : undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'தகவல் சரியில்லை (invalid input)' }
  const input = parsed.data

  // The user (role from the database) and the file are looked up together.
  const [user, app] = await Promise.all([
    getCurrentUser(),
    prisma.application.findUnique({
      where: { id: input.applicationId },
      select: { id: true, refNo: true, status: true, documents: true },
    }),
  ])
  if (!user) redirect('/login')
  if (!app) return { error: 'விண்ணப்பம் கிடைக்கவில்லை (application not found)' }

  const check = checkTransition(user.role, app.status, input.action, input.note)
  if (!check.ok) return { error: check.error }

  const update: Prisma.ApplicationUpdateManyMutationInput = { status: check.to }
  let note = input.note
  let finalText = input.finalText

  if (user.role === 'CLERK' && input.action === 'RETURN') {
    update.returnReason = input.note
    finalText = input.note
  }
  if (user.role === 'CLERK' && input.action === 'DOCS_RECEIVED') {
    const docs = Array.from(new Set([...app.documents, ...(input.documents ?? [])]))
    update.documents = docs
    update.returnReason = null
    update.dueAt = dueDateFrom(new Date())
    const added = docs.filter((d) => !app.documents.includes(d))
    note = note ?? (added.length ? `புதிதாகப் பெற்றவை: ${added.join(', ')}` : undefined)
  }
  if (user.role === 'VAO') {
    if (input.observedIncome === undefined) return { error: 'கண்டறிந்த ஆண்டு வருமானத்தை உள்ளிடவும் (enter observed income)' }
    update.fieldNotes = input.note
    update.observedIncome = input.observedIncome
  }
  if (user.role === 'RI') {
    if (!input.recommendation) return { error: 'பரிந்துரையைத் தேர்ந்தெடுக்கவும் (choose a recommendation)' }
    if (input.certifiedIncome === undefined)
      return { error: 'சான்றில் குறிப்பிட வேண்டிய வருமானம் தேவை (enter income to certify)' }
    update.riRecommendation = input.recommendation
    update.riRemarks = input.note
    update.certifiedIncome = input.certifiedIncome
    // Same layout as the AI suggestion, so the history can show whether the officer changed it.
    finalText = formatReview({
      recommendation: input.recommendation,
      certifiedIncome: input.certifiedIncome,
      reasons: (input.note ?? '')
        .split('\n')
        .map((l) => l.replace(/^[•\-\s]+/, '').trim())
        .filter(Boolean),
    })
  }
  if (user.role === 'TAHSILDAR') {
    if (!finalText) return { error: 'விண்ணப்பதாரருக்கான கடிதம் தேவை (letter to applicant is required)' }
    update.decisionLetter = finalText
    if (input.action === 'APPROVE') {
      if (!input.certifiedIncome) return { error: 'சான்றில் குறிப்பிட வேண்டிய வருமானம் தேவை (enter income to certify)' }
      update.certifiedIncome = input.certifiedIncome
      update.decidedAt = new Date()
    } else if (input.action === 'REJECT') {
      update.decidedAt = new Date()
    } else {
      update.returnReason = input.note
    }
  }

  if (input.aiSuggestion && !finalText) finalText = note

  // Only update if the status is still what we read. This stops double-clicks
  // or two officers acting on the same file at once.
  const done = await prisma.$transaction(async (tx) => {
    const res = await tx.application.updateMany({ where: { id: app.id, status: app.status }, data: update })
    if (res.count !== 1) return false
    await tx.event.create({
      data: {
        applicationId: app.id,
        actorId: user.id,
        actorRole: user.role,
        action: input.action,
        fromStatus: app.status,
        toStatus: check.to,
        note,
        aiSuggestion: input.aiSuggestion,
        aiSource: input.aiSuggestion ? input.aiSource : undefined,
        finalText,
      },
    })
    return true
  })
  if (!done) return { error: 'இந்த விண்ணப்பம் ஏற்கனவே மாற்றப்பட்டுவிட்டது. பக்கத்தைப் புதுப்பிக்கவும் (already changed, refresh)' }

  // Only what this move changes: the queues, this file, the All list and the cached metrics.
  // updateTag also clears prefetched pages in the browser, so no list shows the old status.
  updateTag(METRICS_TAG)
  revalidatePath('/')
  revalidatePath('/applications')
  revalidatePath(`/applications/${app.id}`)
  redirect(`/?done=${input.action}&ref=${encodeURIComponent(app.refNo)}&id=${app.id}`)
}
