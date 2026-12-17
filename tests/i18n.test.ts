import { describe, expect, it } from 'vitest'
import { MESSAGES, parseLang, translator, type MessageKey } from '@/lib/i18n'

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('i18n dictionary', () => {
  const taKeys = Object.keys(MESSAGES.ta).sort()
  const enKeys = Object.keys(MESSAGES.en).sort()

  it('has the same keys in Tamil and English, with no empty strings', () => {
    expect(enKeys).toEqual(taKeys)
    for (const lang of ['ta', 'en'] as const)
      for (const k of taKeys) expect(MESSAGES[lang][k as MessageKey].trim(), `${lang}:${k}`).not.toBe('')
  })

  it('uses the same {placeholders} in both languages', () => {
    for (const k of taKeys) {
      const key = k as MessageKey
      expect(placeholders(MESSAGES.en[key]), k).toEqual(placeholders(MESSAGES.ta[key]))
    }
  })

  it('has both plural forms for every plural key', () => {
    for (const k of taKeys.filter((k) => k.endsWith('.one'))) expect(taKeys).toContain(k.replace(/\.one$/, '.other'))
  })

  it('fills placeholders and picks plural forms', () => {
    const en = translator('en')
    expect(en.t('app.viewOnly', { role: 'VAO' })).toBe('Currently with the VAO. View only for you.')
    expect(en.tn('sla.left', 1)).toBe('1 day left')
    expect(en.tn('sla.left', 3)).toBe('3 days left')
    expect(translator('ta').tn('sla.overdue', 2)).toBe('2 நாள் தாமதம்')
  })

  it('defaults to Tamil for a missing or unknown cookie value', () => {
    expect(parseLang(undefined)).toBe('ta')
    expect(parseLang('fr')).toBe('ta')
    expect(parseLang('en')).toBe('en')
  })
})
