import 'server-only'
import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { checkDocuments, checkNames } from './documents'
import { daysBetween, daysLeft, urgencyOf } from './sla'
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

export async function getQueue(role: Role) {
  const now = new Date()
  const rows = await prisma.application.findMany({
    where: { status: { in: queueStatuses(role) } },
    select: listSelect,
    orderBy: { dueAt: 'asc' },
  })
  const items = rows.map((r) => enrich(r, now))
  const active = items.filter((i) => i.status !== 'RETURNED')
  const returned = items.filter((i) => i.status === 'RETURNED')
  const returnedTotal =
    role === 'CLERK' ? returned.length : await prisma.application.count({ where: { status: 'RETURNED' } })
  return {
    active,
    returned,
    counts: {
      queue: active.length,
      overdue: active.filter((i) => i.urgency === 'overdue').length,
      soon: active.filter((i) => i.urgency === 'soon').length,
      returned: returnedTotal,
    },
  }
}

export type ListFilters = { status?: string; urgency?: string; q?: string; village?: string }

export async function getAllApplications(filters: ListFilters) {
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
  const rows = await prisma.application.findMany({ where, select: listSelect, orderBy: { dueAt: 'asc' } })
  let items = rows.map((r) => enrich(r, now))
  if (filters.urgency && filters.urgency !== 'ALL') items = items.filter((i) => i.urgency === filters.urgency)
  // Open files first (most urgent on top), closed files last.
  items = [...items.filter((i) => i.urgency !== 'closed'), ...items.filter((i) => i.urgency === 'closed')]
  const villages = await prisma.application.findMany({
    distinct: ['villageEn'],
    select: { village: true, villageEn: true },
    orderBy: { villageEn: 'asc' },
  })
  return { items, villages }
}

export async function getApplication(id: string) {
  return prisma.application.findUnique({
    where: { id },
    include: {
      events: {
        orderBy: { createdAt: 'asc' },
        include: { actor: { select: { name: true, nameEn: true } } },
      },
    },
  })
}

export type ApplicationWithEvents = NonNullable<Awaited<ReturnType<typeof getApplication>>>

// Simple impact numbers from the event log (see README: "How to measure impact").
export async function getInsights() {
  const closed = await prisma.application.findMany({
    where: { status: { in: ['APPROVED', 'REJECTED'] }, decidedAt: { not: null } },
    select: { submittedAt: true, decidedAt: true, dueAt: true },
  })
  const days = closed.map((c) => daysBetween(c.submittedAt, c.decidedAt!))
  const onTime = closed.filter((c) => c.decidedAt! <= c.dueAt).length
  const returns = await prisma.event.count({ where: { action: 'RETURN' } })
  const aiEvents = await prisma.event.findMany({
    where: { aiSuggestion: { not: null }, finalText: { not: null } },
    select: { aiSuggestion: true, finalText: true },
  })
  const accepted = aiEvents.filter((e) => e.aiSuggestion!.trim() === e.finalText!.trim()).length
  const open = await prisma.application.count({ where: { status: { notIn: ['APPROVED', 'REJECTED'] } } })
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

// Number shown next to "My queue" in the navigation: every file sitting in the role's queue.
export async function getQueueCount(role: Role) {
  return prisma.application.count({ where: { status: { in: queueStatuses(role) } } })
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
