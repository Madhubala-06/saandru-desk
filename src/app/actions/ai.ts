'use server'

import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { checkDocuments, checkNames } from '@/lib/documents'
import { docCheckAssist, fieldAssist, letterAssist, reviewAssist, type AiResult } from '@/lib/ai/assist'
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
export async function aiAssistAction(req: AiRequest): Promise<AiResponse> {
  // The user and the file are looked up together; only the fields the prompts need are read.
  const [user, app] = await Promise.all([
    getCurrentUser(),
    prisma.application.findUnique({
      where: { id: req.applicationId },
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
    }),
  ])
  if (!user) return { ok: false, error: 'மீண்டும் உள்நுழையவும் (please log in again)' }
  if (!app) return { ok: false, error: 'விண்ணப்பம் கிடைக்கவில்லை (not found)' }
  if (ownerOf(app.status) !== user.role) return { ok: false, error: 'இந்த நிலையில் உங்கள் பணி இல்லை (not your step)' }

  const docs = checkDocuments(app.incomeType, app.documents)
  const names = checkNames(app)

  switch (req.step) {
    case 'doc':
      return {
        ok: true,
        result: await docCheckAssist({
          incomeType: app.incomeType,
          missing: docs.missing,
          names: names.checks.map((c) => ({ documentTa: c.ta, result: c.result })),
        }),
      }
    case 'field':
      return {
        ok: true,
        result: await fieldAssist({
          incomeType: app.incomeType,
          declaredIncome: app.declaredIncome,
          fieldNotes: req.fieldNotes.slice(0, 4000),
          observedIncome: req.observedIncome,
        }),
      }
    case 'review':
      return {
        ok: true,
        result: await reviewAssist({
          incomeType: app.incomeType,
          declaredIncome: app.declaredIncome,
          observedIncome: app.observedIncome,
          missing: docs.missing,
          nameWorst: names.worst,
          fieldNotes: app.fieldNotes,
          purpose: app.purpose,
        }),
      }
    case 'letter':
      return {
        ok: true,
        result: await letterAssist(
          {
            decision: req.decision,
            refNo: app.refNo,
            certifiedIncome: req.certifiedIncome || app.certifiedIncome || app.observedIncome || app.declaredIncome,
            reason: req.reason.slice(0, 1000),
            purpose: app.purpose,
          },
          app.applicantNameTa,
        ),
      }
  }
}
