import { describe, expect, it } from 'vitest'
import { personName, placeName, PURPOSE_EN, purposeText, villageName } from '@/lib/data-en'

describe('English data', () => {
  it('translates the taluk and district, and leaves unknown places as they are', () => {
    expect(placeName('பாளையங்கோட்டை', 'en')).toBe('Palayamkottai')
    expect(placeName('திருநெல்வேலி', 'en')).toBe('Tirunelveli')
    expect(placeName('பாளையங்கோட்டை', 'ta')).toBe('பாளையங்கோட்டை')
    expect(placeName('தெரியாத ஊர்', 'en')).toBe('தெரியாத ஊர்')
  })

  it('prefers the stored English purpose, then the dictionary, then Tamil', () => {
    const ta = 'முதலமைச்சர் மருத்துவக் காப்பீட்டுத் திட்டம்'
    expect(purposeText({ purpose: ta, purposeEn: 'CM health insurance' }, 'en')).toBe('CM health insurance')
    expect(purposeText({ purpose: ta, purposeEn: null }, 'en')).toBe("Chief Minister's health insurance scheme")
    expect(purposeText({ purpose: ta, purposeEn: '  ' }, 'en')).toBe("Chief Minister's health insurance scheme")
    expect(purposeText({ purpose: 'வேறு நோக்கம்', purposeEn: null }, 'en')).toBe('வேறு நோக்கம்')
    expect(purposeText({ purpose: ta, purposeEn: 'x' }, 'ta')).toBe(ta)
  })

  it('has an English value for every purpose in the dictionary', () => {
    for (const [ta, en] of Object.entries(PURPOSE_EN)) {
      expect(en.trim(), ta).not.toBe('')
      expect(en, ta).not.toMatch(/[\u0B80-\u0BFF]/)
    }
  })

  it('shows English names first in English mode, with the Tamil spelling as secondary', () => {
    expect(personName('சுப்பையா', 'Subbaiah', 'en')).toEqual({
      primary: 'Subbaiah',
      secondary: 'சுப்பையா',
      primaryLang: 'en',
    })
    expect(personName('சுப்பையா', 'Subbaiah', 'ta')).toEqual({
      primary: 'சுப்பையா',
      secondary: 'Subbaiah',
      primaryLang: 'ta',
    })
    // No English spelling yet: Tamil stays primary in both languages.
    expect(personName('சுப்பையா', null, 'en')).toEqual({ primary: 'சுப்பையா', secondary: null, primaryLang: 'ta' })
  })

  it('picks the village in the chosen language', () => {
    const v = { village: 'சீவலப்பேரி', villageEn: 'Seevalaperi' }
    expect(villageName(v, 'en')).toBe('Seevalaperi')
    expect(villageName(v, 'ta')).toBe('சீவலப்பேரி')
    expect(villageName({ village: 'சீவலப்பேரி', villageEn: '' }, 'en')).toBe('சீவலப்பேரி')
  })
})
