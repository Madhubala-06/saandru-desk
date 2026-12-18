// Limits that protect the AI budget and the login form. The decisions are plain functions
// (unit tested in tests/limits.test.ts); the counts come from the database (AiCall and
// LoginAttempt tables), so the limits hold across several server instances.

// AI: at most 30 model requests per user in 10 minutes. Over the limit, the officer still gets
// the rule-based suggestion, with a short note.
export const AI_LIMIT = { max: 30, windowMs: 10 * 60_000 }

export function aiLimitReached(recentCalls: number, max = AI_LIMIT.max): boolean {
  return recentCalls >= max
}

// Login: after 5 failed attempts for one email within 15 minutes, refuse further tries until
// 5 minutes after the last failure. A success resets the count. The same generic message is
// shown whether or not the email exists, so the throttle does not reveal accounts.
export const LOGIN_LIMIT = { maxFailures: 5, windowMs: 15 * 60_000, lockMs: 5 * 60_000 }

export type LoginAttemptRow = { success: boolean; createdAt: Date }

// `attempts` must be newest first.
export function loginLock(
  attempts: LoginAttemptRow[],
  now: Date,
  limit = LOGIN_LIMIT,
): { locked: boolean; retryAfterMs: number } {
  const since = now.getTime() - limit.windowMs
  let failures = 0
  let lastFailure = 0
  for (const a of attempts) {
    if (a.createdAt.getTime() < since || a.success) break
    if (failures === 0) lastFailure = a.createdAt.getTime()
    failures++
  }
  if (failures < limit.maxFailures) return { locked: false, retryAfterMs: 0 }
  const retryAfterMs = lastFailure + limit.lockMs - now.getTime()
  return retryAfterMs > 0 ? { locked: true, retryAfterMs } : { locked: false, retryAfterMs: 0 }
}
