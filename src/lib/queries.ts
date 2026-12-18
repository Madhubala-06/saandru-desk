import 'server-only'
import { cache } from 'react'
import { cacheLife, cacheTag } from 'next/cache'
import { connection } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { summariseUsage } from './ai/usage-summary'
import { checkDocuments, checkNames } from './documents'
import { daysBetween, daysLeft, urgencyOf } from './sla'
import { sameText } from './word-diff'
import type { Role, Status } from './workflow'

// Statuses that sit in each role's queue.
export function queueStatuses(role: Role): Status[] {
  switch (role) {
    case 'CLERK':
      return ['DOC_CHECK', 'RETURNED']
    case 'VAO':
      return ['FIELD_VERIFICATION']
    case 'RI':
      return ['RI_REVIEW']
    case 'TAHSILDAR':
      return ['TAHSILDAR_DECISION']
  }
}

const listSelect = {
  id: true,
  refNo: true,
  applicantNameTa: true,
  applicantName: true,
  nameOnAadhaar: true,
  nameOnRationCard: true,
  village: true,
  villageEn: true,
  purpose: true,
  incomeType: true,
  declaredIncome: true,
  observedIncome: true,
  documents: true,
  status: true,
  submittedAt: true,
  dueAt: true,
  decidedAt: true,
} satisfies Prisma.ApplicationSelect

type ListRow = Prisma.ApplicationGetPayload<{ select: typeof listSelect }>

function enrich(row: ListRow, now: Date) {
  const docs = checkDocuments(row.incomeType, row.documents)
  const names = checkNames(row)
  return {
    ...row,
    daysLeft: daysLeft(row.dueAt, now),
    urgency: urgencyOf(row.status, row.dueAt, now),
    missingDocs: docs.missing.length,
    nameWorst: names.worst,
  }
}

export type QueueItem = ReturnType<typeof enrich>

// One query for the files plus, for roles other than the clerk, the per-status counts (shared
// with the navigation). Both run at the same time. Urgency counts are derived from the rows, not extra queries.
export async function getQueue(role: Role) {
  await connection()
  const now = new Date()
  const [rows, returnedOthers] = await Promise.all([
    prisma.application.findMany({
      where: { status: { in: queueStatuses(role) } },
      select: listSelect,
      orderBy: { dueAt: 'asc' },
    }),
    role === 'CLERK' ? null : getStatusCounts().then((c) => c.RETURNED ?? 0),
  ])
  const items = rows.map((r) => enrich(r, now))
  const active = items.filter((i) => i.status !== 'RETURNED')
  const returned = items.filter((i) => i.status === 'RETURNED')
  return {
    active,
    returned,
    counts: {
      queue: active.length,
      overdue: active.filter((i) => i.urgency === 'overdue').length,
      soon: active.filter((i) => i.urgency === 'soon').length,
      returned: returnedOthers ?? returned.length,
    },
  }
}

export type ListFilters = { status?: string; urgency?: string; q?: string; village?: string }

export async function getAllApplications(filters: ListFilters) {
  await connection()
  const now = new Date()
  const where: Prisma.ApplicationWhereInput = {}
  if (filters.status && filters.status !== 'ALL') where.status = filters.status as Status
  if (filters.village) where.villageEn = filters.village
  if (filters.q?.trim()) {
    const q = filters.q.trim()
    where.OR = [
      { applicantNameTa: { contains: q } },
      { applicantName: { contains: q, mode: 'insensitive' } },
      { refNo: { contains: q, mode: 'insensitive' } },
    ]
  }
  // The list and the village options do not depend on each other: fetch them together.
  const [rows, villages] = await Promise.all([
    prisma.application.findMany({ where, select: listSelect, orderBy: { dueAt: 'asc' } }),
    prisma.application.findMany({
      distinct: ['villageEn'],
      select: { village: true, villageEn: true },
      orderBy: { villageEn: 'asc' },
    }),
  ])
  let items = rows.map((r) => enrich(r, now))
  if (filters.urgency && filters.urgency !== 'ALL') items = items.filter((i) => i.urgency === filters.urgency)
  // Open files first (most urgent on top), closed files last.
  items = [...items.filter((i) => i.urgency !== 'closed'), ...items.filter((i) => i.urgency === 'closed')]
  return { items, villages }
}

// The file itself, without its history, so the main part of the page does not wait for the
// event log. cache(): the page and anything else in the same request share one query.
export const getApplication = cache(async (id: string) => {
  await connection()
  return prisma.application.findUnique({ where: { id } })
})

export type ApplicationDetail = NonNullable<Awaited<ReturnType<typeof getApplication>>>

// The event log for one file, oldest first, with the officer's names. Streamed separately.
// Events and officer names are two independent queries run together (an `include` would run
// them one after the other); a taluk office has only a few dozen officers.
export async function getHistory(applicationId: string) {
  await connection()
  const [events, officers] = await Promise.all([
    prisma.event.findMany({
      where: { applicationId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        action: true,
        actorId: true,
        actorRole: true,
        fromStatus: true,
        toStatus: true,
        note: true,
        aiSuggestion: true,
        aiSource: true,
        finalText: true,
        createdAt: true,
      },
    }),
    prisma.user.findMany({ select: { id: true, name: true, nameEn: true } }),
  ])
  const byId = new Map(officers.map((o) => [o.id, o]))
  return events.map(({ actorId, ...e }) => {
    const actor = actorId ? byId.get(actorId) : undefined
    return { ...e, actor: actor ? { name: actor.name, nameEn: actor.nameEn } : null }
  })
}

export type HistoryEvent = Awaited<ReturnType<typeof getHistory>>[number]

export const METRICS_TAG = 'metrics'

// Simple impact numbers from the event log (see README: "How to measure impact").
// Cached across requests ('use cache'), tagged so every workflow action refreshes it with
// updateTag(METRICS_TAG). The four queries are independent and run together.
export async function getInsights() {
  'use cache'
  cacheTag(METRICS_TAG)
  cacheLife('minutes')
  const [closed, returns, aiEvents, open] = await Promise.all([
    prisma.application.findMany({
      where: { status: { in: ['APPROVED', 'REJECTED'] }, decidedAt: { not: null } },
      select: { submittedAt: true, decidedAt: true, dueAt: true },
    }),
    prisma.event.count({ where: { action: 'RETURN' } }),
    prisma.event.findMany({
      where: { aiSuggestion: { not: null }, finalText: { not: null } },
      select: { aiSuggestion: true, finalText: true },
    }),
    prisma.application.count({ where: { status: { notIn: ['APPROVED', 'REJECTED'] } } }),
  ])
  const days = closed.map((c) => daysBetween(c.submittedAt, c.decidedAt!))
  const onTime = closed.filter((c) => c.decidedAt! <= c.dueAt).length
  const accepted = aiEvents.filter((e) => sameText(e.aiSuggestion!, e.finalText!)).length
  return {
    decided: closed.length,
    avgDays: days.length ? Math.round((days.reduce((a, b) => a + b, 0) / days.length) * 10) / 10 : null,
    onTimePct: closed.length ? Math.round((onTime / closed.length) * 100) : null,
    returns,
    aiUsed: aiEvents.length,
    aiAcceptedAsIs: accepted,
    open,
  }
}

// AI usage over the last 30 days, per feature (AiCall rows written by src/app/actions/ai.ts).
export const AI_USAGE_DAYS = 30
export async function getAiUsage() {
  await connection()
  const rows = await prisma.aiCall.groupBy({
    by: ['feature', 'source'],
    where: { createdAt: { gte: new Date(Date.now() - AI_USAGE_DAYS * 86_400_000) } },
    _count: { _all: true },
    _sum: { latencyMs: true, inputTokens: true, outputTokens: true, costUsd: true },
  })
  return summariseUsage(rows)
}

// Files per status in one grouped query, shared by everything in the same request (cache()):
// the navigation count and the "Returned" tab both read from it.
export const getStatusCounts = cache(async (): Promise<Partial<Record<Status, number>>> => {
  await connection()
  const rows = await prisma.application.groupBy({ by: ['status'], _count: { _all: true } })
  return Object.fromEntries(rows.map((r) => [r.status, r._count._all]))
})

// Number shown next to "My queue" in the navigation: every file sitting in the role's queue.
export async function getQueueCount(role: Role) {
  const counts = await getStatusCounts()
  return queueStatuses(role).reduce((n, s) => n + (counts[s] ?? 0), 0)
}

// Lightweight list for the command palette (Ctrl/Cmd+K). Scoped on the server: the Tahsildar can
// search every file in the taluk, other roles only the files in their own queue.
export async function getPaletteItems(role: Role) {
  return prisma.application.findMany({
    where: role === 'TAHSILDAR' ? {} : { status: { in: queueStatuses(role) } },
    select: { id: true, refNo: true, applicantNameTa: true, applicantName: true, villageEn: true, status: true },
    orderBy: { dueAt: 'asc' },
    take: 500,
  })
}

export type PaletteItem = Awaited<ReturnType<typeof getPaletteItems>>[number]
