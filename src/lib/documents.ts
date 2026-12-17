// Deterministic document and name checks for step 1 (ஆவண சரிபார்ப்பு).
// These run before any AI, so the clerk always gets a reliable checklist.

export type IncomeType = 'SALARIED' | 'FARMER' | 'DAILY_WAGE' | 'SELF_EMPLOYED'

export const DOCS = {
  PHOTO: { ta: 'விண்ணப்பதாரர் புகைப்படம்', en: 'Applicant photo' },
  AADHAAR: { ta: 'ஆதார் அட்டை', en: 'Aadhaar card' },
  ADDRESS_PROOF: { ta: 'முகவரிச் சான்று', en: 'Address proof' },
  RATION_CARD: { ta: 'குடும்ப அட்டை (ஸ்மார்ட் கார்டு)', en: 'Family / smart card' },
  SELF_DECLARATION: { ta: 'சுய உறுதிமொழிப் படிவம்', en: 'Self-declaration' },
  SALARY_CERT: { ta: 'சம்பளச் சான்றிதழ்', en: 'Salary certificate' },
  PAN: { ta: 'பான் அட்டை', en: 'PAN card' },
  LAND_RECORD: { ta: 'நில உடைமை ஆவணம் (சிட்டா / அடங்கல்)', en: 'Land record (Chitta / Adangal)' },
} as const

export type DocCode = keyof typeof DOCS
export const DOC_CODES = Object.keys(DOCS) as DocCode[]

// Each requirement is a group: at least one document in the group must be present.
type Requirement = { anyOf: DocCode[]; ta: string; en: string }

const COMMON: Requirement[] = [
  { anyOf: ['PHOTO'], ...DOCS.PHOTO },
  { anyOf: ['AADHAAR'], ...DOCS.AADHAAR },
  { anyOf: ['ADDRESS_PROOF'], ...DOCS.ADDRESS_PROOF },
  { anyOf: ['RATION_CARD'], ...DOCS.RATION_CARD },
  { anyOf: ['SELF_DECLARATION'], ...DOCS.SELF_DECLARATION },
]

const BY_INCOME: Record<IncomeType, Requirement[]> = {
  SALARIED: [{ anyOf: ['SALARY_CERT', 'PAN'], ta: 'வருமானச் சான்று (சம்பளச் சான்றிதழ் / பான்)', en: 'Income proof' }],
  FARMER: [{ anyOf: ['LAND_RECORD'], ...DOCS.LAND_RECORD }],
  // Daily wage and small business income is confirmed by the self-declaration plus the VAO field visit.
  DAILY_WAGE: [],
  SELF_EMPLOYED: [],
}

export function requirementsFor(incomeType: IncomeType): Requirement[] {
  return [...COMMON, ...BY_INCOME[incomeType]]
}

export type DocCheckItem = { ta: string; en: string; present: boolean }

export function checkDocuments(incomeType: IncomeType, submitted: string[]) {
  const have = new Set(submitted)
  const items: DocCheckItem[] = requirementsFor(incomeType).map((r) => ({
    ta: r.ta,
    en: r.en,
    present: r.anyOf.some((d) => have.has(d)),
  }))
  const missing = items.filter((i) => !i.present)
  return { items, missing, complete: missing.length === 0 }
}

// ---------- Name matching ----------

// Remove punctuation and initials (single letters like "S." or "K"), uppercase, keep order.
export function nameTokens(name: string): string[] {
  return name
    .toUpperCase()
    .replace(/[^A-Z\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1)
}

export function normaliseName(name: string): string {
  return nameTokens(name).join('')
}

// A rough sound-alike key for common Tamil-to-English spelling differences
// (e.g. "Muthulatchumi" vs "Muthulakshmi", "Saravanan" vs "Sharavanan").
// Keeps the first letter and the consonant skeleton after folding common spelling variants.
export function phoneticKey(name: string): string {
  const folded = normaliseName(name)
    .replace(/TCH|KSH|CH|SH/g, 'S')
    .replace(/ZH/g, 'L')
    .replace(/TH/g, 'T')
    .replace(/DH/g, 'D')
    .replace(/PH/g, 'P')
    .replace(/W/g, 'V')
    .replace(/Y/g, 'I')
  if (!folded) return ''
  const rest = folded.slice(1).replace(/[AEIOU]/g, '')
  return (folded[0] + rest).replace(/([A-Z])\1+/g, '$1')
}

export type NameMatch = 'match' | 'minor' | 'mismatch'

export function compareNames(a: string, b: string): NameMatch {
  if (!a.trim() || !b.trim()) return 'mismatch'
  const na = normaliseName(a)
  const nb = normaliseName(b)
  if (na === nb) return 'match'
  const sa = [...nameTokens(a)].sort().join('')
  const sb = [...nameTokens(b)].sort().join('')
  if (sa === sb) return 'match'
  if (phoneticKey(a) === phoneticKey(b)) return 'minor'
  return 'mismatch'
}

export type NameCheck = {
  document: 'AADHAAR' | 'RATION_CARD'
  ta: string
  en: string
  value: string
  result: NameMatch
}

export function checkNames(app: { applicantName: string; nameOnAadhaar: string; nameOnRationCard: string }) {
  const checks: NameCheck[] = [
    {
      document: 'AADHAAR',
      ...DOCS.AADHAAR,
      value: app.nameOnAadhaar,
      result: compareNames(app.applicantName, app.nameOnAadhaar),
    },
    {
      document: 'RATION_CARD',
      ...DOCS.RATION_CARD,
      value: app.nameOnRationCard,
      result: compareNames(app.applicantName, app.nameOnRationCard),
    },
  ]
  const worst: NameMatch = checks.some((c) => c.result === 'mismatch')
    ? 'mismatch'
    : checks.some((c) => c.result === 'minor')
      ? 'minor'
      : 'match'
  return { checks, worst }
}
