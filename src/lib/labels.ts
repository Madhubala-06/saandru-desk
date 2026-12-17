// Tamil-first labels with short English helper text.
import type { Action, Role, Status } from './workflow'
import type { IncomeType } from './documents'

type Label = { ta: string; en: string }

export const ROLE_LABELS: Record<Role, Label> = {
  CLERK: { ta: 'இளநிலை உதவியாளர்', en: 'Taluk clerk' },
  VAO: { ta: 'கிராம நிர்வாக அலுவலர்', en: 'VAO' },
  RI: { ta: 'வருவாய் ஆய்வாளர்', en: 'Revenue Inspector' },
  TAHSILDAR: { ta: 'வட்டாட்சியர்', en: 'Tahsildar' },
}

export const ACTOR_ROLE_LABELS: Record<string, Label> = {
  ...ROLE_LABELS,
  CITIZEN: { ta: 'விண்ணப்பதாரர்', en: 'Citizen (e-Sevai)' },
  SYSTEM: { ta: 'அமைப்பு', en: 'System' },
}

export const STATUS_LABELS: Record<Status, Label> = {
  DOC_CHECK: { ta: 'ஆவண சரிபார்ப்பு', en: 'Document check' },
  FIELD_VERIFICATION: { ta: 'கள ஆய்வு', en: 'Field verification' },
  RI_REVIEW: { ta: 'பரிசீலனை', en: 'RI review' },
  TAHSILDAR_DECISION: { ta: 'முடிவு', en: 'Tahsildar decision' },
  RETURNED: { ta: 'திருப்பி அனுப்பப்பட்டது', en: 'Returned, awaiting documents' },
  APPROVED: { ta: 'சான்று வழங்கப்பட்டது', en: 'Approved' },
  REJECTED: { ta: 'நிராகரிக்கப்பட்டது', en: 'Rejected' },
}

export const ACTION_LABELS: Record<Action | 'SUBMITTED', Label> = {
  SUBMITTED: { ta: 'இ-சேவை வழியாக விண்ணப்பிக்கப்பட்டது', en: 'Applied on e-Sevai' },
  FORWARD: { ta: 'அடுத்த நிலைக்கு அனுப்பப்பட்டது', en: 'Forwarded' },
  RETURN: { ta: 'திருப்பி அனுப்பப்பட்டது', en: 'Returned' },
  DOCS_RECEIVED: { ta: 'ஆவணங்கள் பெறப்பட்டன', en: 'Documents received' },
  APPROVE: { ta: 'ஒப்புதல் அளிக்கப்பட்டது', en: 'Approved' },
  REJECT: { ta: 'நிராகரிக்கப்பட்டது', en: 'Rejected' },
}

export const INCOME_TYPE_LABELS: Record<IncomeType, Label> = {
  SALARIED: { ta: 'மாத ஊதியம்', en: 'Salaried' },
  FARMER: { ta: 'விவசாயம்', en: 'Farmer' },
  DAILY_WAGE: { ta: 'தினக்கூலி', en: 'Daily wage' },
  SELF_EMPLOYED: { ta: 'சுயதொழில் / சிறு கடை', en: 'Self-employed / small shop' },
}

export const RECOMMENDATION_LABELS: Record<string, Label> = {
  APPROVE: { ta: 'சான்று வழங்கலாம்', en: 'Recommend approval' },
  REJECT: { ta: 'நிராகரிக்கலாம்', en: 'Recommend rejection' },
  RETURN: { ta: 'ஆவணங்களுக்குத் திருப்பலாம்', en: 'Recommend return' },
}
