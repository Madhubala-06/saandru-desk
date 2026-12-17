// Compare the income the citizen declared with what the VAO observed in the field.

export const INCOME_DIFF_THRESHOLD = 0.2

export type IncomeDiff = { flagged: boolean; percent: number; direction: 'higher' | 'lower' | 'same' }

export function incomeDifference(declared: number, observed: number | null | undefined): IncomeDiff | null {
  if (observed === null || observed === undefined || Number.isNaN(observed)) return null
  if (declared <= 0) {
    return observed > 0
      ? { flagged: true, percent: 100, direction: 'higher' }
      : { flagged: false, percent: 0, direction: 'same' }
  }
  const ratio = (observed - declared) / declared
  const percent = Math.round(Math.abs(ratio) * 100)
  const direction = ratio > 0 ? 'higher' : ratio < 0 ? 'lower' : 'same'
  return { flagged: Math.abs(ratio) > INCOME_DIFF_THRESHOLD, percent, direction }
}

// Pull rupee amounts out of free text, e.g. "ஆண்டு வருமானம் ரூ.84,000" or "மாதம் 6000".
// Returns the largest yearly figure found (monthly figures are multiplied by 12).
export function extractYearlyIncome(text: string): number | null {
  const re = /(\d{1,2}(?:,\d{2})*,\d{3}|\d{3,7})/g
  let best: number | null = null
  for (const m of text.matchAll(re)) {
    const value = Number(m[1].replace(/,/g, ''))
    if (!value || value < 500) continue
    // Look at the few words just before the number to decide if it is a monthly figure.
    const before = text.slice(Math.max(0, (m.index ?? 0) - 25), m.index).toLowerCase()
    const monthly = /மாத|month/.test(before) && !/ஆண்டு|வருடம்|year/.test(before)
    const yearly = monthly ? value * 12 : value
    if (best === null || yearly > best) best = yearly
  }
  return best
}
