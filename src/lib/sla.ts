// The 15-day time limit for income certificates, and urgency levels for the queue.

export const SLA_DAYS = 15
const DAY_MS = 24 * 60 * 60 * 1000

export type Urgency = 'overdue' | 'soon' | 'ok' | 'paused' | 'closed'

export function dueDateFrom(start: Date): Date {
  return new Date(start.getTime() + SLA_DAYS * DAY_MS)
}

export function daysLeft(dueAt: Date, now: Date = new Date()): number {
  return Math.ceil((dueAt.getTime() - now.getTime()) / DAY_MS)
}

export function urgencyOf(status: string, dueAt: Date, now: Date = new Date()): Urgency {
  if (status === 'APPROVED' || status === 'REJECTED') return 'closed'
  if (status === 'RETURNED') return 'paused'
  const d = daysLeft(dueAt, now)
  if (d < 0) return 'overdue'
  if (d <= 3) return 'soon'
  return 'ok'
}

export function daysBetween(a: Date, b: Date): number {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / DAY_MS))
}
