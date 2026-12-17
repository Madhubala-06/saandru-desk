import { describe, expect, it } from 'vitest'
import { changeCount, tokens, wordDiff } from '@/lib/word-diff'

const join = (parts: ReturnType<typeof wordDiff>, side: 'before' | 'after') => parts.map((p) => p[side]).join('')

describe('wordDiff', () => {
  it('rebuilds both texts exactly', () => {
    const a = 'ஆண்டு வருமானம் ரூ.80,000 எனச் சரிபார்க்கப்பட்டது.'
    const b = 'ஆண்டு வருமானம் ரூ.85,000 என நேரில் சரிபார்க்கப்பட்டது.'
    const parts = wordDiff(a, b)
    expect(join(parts, 'before')).toBe(a)
    expect(join(parts, 'after')).toBe(b)
  })

  it('marks only the changed words', () => {
    const parts = wordDiff('We meet on Friday to review.', 'We meet on Thursday to review.')
    expect(parts.filter((p) => p.changed)).toEqual([{ before: 'Friday', after: 'Thursday', changed: true }])
    expect(changeCount(parts)).toBe(1)
  })

  it('keeps Tamil vowel signs with their letters', () => {
    expect(tokens('சான்று மேசை')).toEqual(['சான்று', ' ', 'மேசை'])
  })

  it('reports no changes for identical text', () => {
    const parts = wordDiff('ஒரே உரை', 'ஒரே உரை')
    expect(changeCount(parts)).toBe(0)
    expect(parts).toHaveLength(1)
  })

  it('handles additions and removals at the ends', () => {
    expect(wordDiff('', 'புதிய')).toEqual([{ before: '', after: 'புதிய', changed: true }])
    const removed = wordDiff('வட்டாட்சியர், பாளையங்கோட்டை', 'வட்டாட்சியர்')
    expect(join(removed, 'after')).toBe('வட்டாட்சியர்')
    expect(changeCount(removed)).toBe(1)
  })
})
