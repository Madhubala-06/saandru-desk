// Pure workflow rules for the income certificate (REV-103) process.
// No database or framework imports here, so it can be unit tested and reused on the server.

export const ROLES = ['CLERK', 'VAO', 'RI', 'TAHSILDAR'] as const
export type Role = (typeof ROLES)[number]

export const STATUSES = [
  'DOC_CHECK',
  'FIELD_VERIFICATION',
  'RI_REVIEW',
  'TAHSILDAR_DECISION',
  'RETURNED',
  'APPROVED',
  'REJECTED',
] as const
export type Status = (typeof STATUSES)[number]

export const ACTIONS = ['FORWARD', 'RETURN', 'DOCS_RECEIVED', 'APPROVE', 'REJECT'] as const
export type Action = (typeof ACTIONS)[number]

export type Recommendation = 'APPROVE' | 'REJECT' | 'RETURN'

// The four working steps, in order. RETURNED / APPROVED / REJECTED are not steps.
export const STEPS: { status: Status; role: Role; step: number }[] = [
  { status: 'DOC_CHECK', role: 'CLERK', step: 1 },
  { status: 'FIELD_VERIFICATION', role: 'VAO', step: 2 },
  { status: 'RI_REVIEW', role: 'RI', step: 3 },
  { status: 'TAHSILDAR_DECISION', role: 'TAHSILDAR', step: 4 },
]

type Transition = { role: Role; from: Status; action: Action; to: Status; needsNote?: boolean }

// The full list of allowed moves. Anything not in this list is rejected by the server.
export const TRANSITIONS: Transition[] = [
  { role: 'CLERK', from: 'DOC_CHECK', action: 'FORWARD', to: 'FIELD_VERIFICATION' },
  { role: 'CLERK', from: 'DOC_CHECK', action: 'RETURN', to: 'RETURNED', needsNote: true },
  { role: 'CLERK', from: 'RETURNED', action: 'DOCS_RECEIVED', to: 'DOC_CHECK' },
  { role: 'VAO', from: 'FIELD_VERIFICATION', action: 'FORWARD', to: 'RI_REVIEW', needsNote: true },
  { role: 'RI', from: 'RI_REVIEW', action: 'FORWARD', to: 'TAHSILDAR_DECISION', needsNote: true },
  { role: 'TAHSILDAR', from: 'TAHSILDAR_DECISION', action: 'APPROVE', to: 'APPROVED' },
  { role: 'TAHSILDAR', from: 'TAHSILDAR_DECISION', action: 'REJECT', to: 'REJECTED', needsNote: true },
  { role: 'TAHSILDAR', from: 'TAHSILDAR_DECISION', action: 'RETURN', to: 'RETURNED', needsNote: true },
]

export type TransitionResult = { ok: true; to: Status } | { ok: false; error: string }

export function ownerOf(status: Status): Role | null {
  if (status === 'RETURNED') return 'CLERK'
  return STEPS.find((s) => s.status === status)?.role ?? null
}

export function stepNumber(status: Status): number | null {
  return STEPS.find((s) => s.status === status)?.step ?? null
}

export function isClosed(status: Status): boolean {
  return status === 'APPROVED' || status === 'REJECTED'
}

export function allowedActions(role: Role, status: Status): Action[] {
  return TRANSITIONS.filter((t) => t.role === role && t.from === status).map((t) => t.action)
}

export function checkTransition(role: Role, status: Status, action: Action, note?: string | null): TransitionResult {
  if (isClosed(status)) return { ok: false, error: 'இந்த விண்ணப்பம் ஏற்கனவே முடிக்கப்பட்டது (already closed)' }
  const owner = ownerOf(status)
  if (owner !== role) return { ok: false, error: 'இந்த நிலையில் உங்கள் பணி இல்லை (not your step)' }
  const t = TRANSITIONS.find((x) => x.role === role && x.from === status && x.action === action)
  if (!t) return { ok: false, error: 'இந்த நடவடிக்கை அனுமதிக்கப்படவில்லை (action not allowed)' }
  if (t.needsNote && !note?.trim()) return { ok: false, error: 'காரணம் / குறிப்பு தேவை (a note is required)' }
  return { ok: true, to: t.to }
}
