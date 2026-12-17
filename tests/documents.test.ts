import { describe, expect, it } from 'vitest'
import { checkDocuments, checkNames, compareNames } from '@/lib/documents'

const BASE = ['PHOTO', 'AADHAAR', 'ADDRESS_PROOF', 'RATION_CARD', 'SELF_DECLARATION']

describe('document check', () => {
  it('passes a complete salaried file with either salary certificate or PAN', () => {
    expect(checkDocuments('SALARIED', [...BASE, 'SALARY_CERT']).complete).toBe(true)
    expect(checkDocuments('SALARIED', [...BASE, 'PAN']).complete).toBe(true)
  })

  it('flags missing income proof for salaried and land record for farmers', () => {
    const salaried = checkDocuments('SALARIED', BASE)
    expect(salaried.complete).toBe(false)
    expect(salaried.missing.map((m) => m.en)).toEqual(['Income proof'])
    const farmer = checkDocuments('FARMER', BASE)
    expect(farmer.missing.map((m) => m.en)).toEqual(['Land record (Chitta / Adangal)'])
  })

  it('does not ask daily wage workers for extra income documents', () => {
    expect(checkDocuments('DAILY_WAGE', BASE).complete).toBe(true)
  })

  it('flags missing common documents like the ration card', () => {
    const r = checkDocuments('DAILY_WAGE', ['PHOTO', 'AADHAAR', 'ADDRESS_PROOF', 'SELF_DECLARATION'])
    expect(r.missing.map((m) => m.en)).toEqual(['Family / smart card'])
  })
})

describe('name matching', () => {
  it('ignores initials, dots, spacing and word order', () => {
    expect(compareNames('Muthulakshmi S', 'S. Muthu Lakshmi')).toBe('match')
    expect(compareNames('K. Ramesh Kumar', 'Kumar Ramesh')).toBe('match')
    expect(compareNames('PONNAMMAL', 'ponnammal')).toBe('match')
  })

  it('treats common Tamil transliteration differences as minor', () => {
    expect(compareNames('Muthulakshmi', 'Muthulatchumi')).toBe('minor')
    expect(compareNames('Saravanan', 'Sharavanan')).toBe('minor')
  })

  it('flags genuinely different names as a mismatch', () => {
    expect(compareNames('Selvaraj', 'Senthil Kumar')).toBe('mismatch')
    expect(compareNames('Murugan', '')).toBe('mismatch')
  })

  it('reports the worst result across Aadhaar and ration card', () => {
    const r = checkNames({ applicantName: 'Ramesh', nameOnAadhaar: 'Ramesh', nameOnRationCard: 'Rajesh Kannan' })
    expect(r.worst).toBe('mismatch')
    expect(r.checks[0].result).toBe('match')
  })
})
