import { describe, expect, it } from 'vitest'
import { extractYearlyIncome, incomeDifference } from '@/lib/income'

describe('income difference flag', () => {
  it('flags differences above 20%', () => {
    expect(incomeDifference(60000, 96000)).toEqual({ flagged: true, percent: 60, direction: 'higher' })
    expect(incomeDifference(100000, 70000)?.flagged).toBe(true)
  })

  it('does not flag differences of 20% or less', () => {
    expect(incomeDifference(100000, 120000)?.flagged).toBe(false)
    expect(incomeDifference(100000, 85000)?.flagged).toBe(false)
  })

  it('returns null when nothing was observed', () => {
    expect(incomeDifference(50000, null)).toBeNull()
  })

  it('reads yearly and monthly amounts from Tamil notes', () => {
    expect(extractYearlyIncome('ஆண்டு வருமானம் ரூ.84,000 என தெரிகிறது')).toBe(84000)
    expect(extractYearlyIncome('மகன் மாதம் ரூ. 9000 சம்பளம்')).toBe(108000)
    expect(extractYearlyIncome('குறிப்பு இல்லை')).toBeNull()
  })
})
