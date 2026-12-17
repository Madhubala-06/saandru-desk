// English versions of application data that is stored in Tamil.
//
// Taluk and district are the same for every file in this office, so they come from a small
// dictionary instead of database columns. Purpose and parent / spouse name are per file and live in
// the nullable `purposeEn` and `parentNameEn` columns. Rows created before those columns existed
// fall back to the purpose dictionary, and finally to the Tamil text, so English mode never shows
// an empty cell.
import type { Lang } from './i18n'

export const PLACE_EN: Record<string, string> = {
  பாளையங்கோட்டை: 'Palayamkottai',
  திருநெல்வேலி: 'Tirunelveli',
}

// Common purposes written on e-Sevai income certificate applications.
export const PURPOSE_EN: Record<string, string> = {
  'கல்லூரி சேர்க்கை (மகள்)': 'College admission (daughter)',
  'கல்லூரி சேர்க்கை (மகன்)': 'College admission (son)',
  'பயிர்க் கடன்': 'Crop loan',
  'பயிர்க் காப்பீடு': 'Crop insurance',
  'முதலமைச்சர் மருத்துவக் காப்பீட்டுத் திட்டம்': "Chief Minister's health insurance scheme",
  'கல்வி உதவித்தொகை (மகள்)': 'Scholarship (daughter)',
  'கல்வி உதவித்தொகை (மகன்)': 'Scholarship (son)',
  'கல்வி உதவித்தொகை (பேரன்)': 'Scholarship (grandson)',
  'வங்கிக் கல்விக் கடன்': 'Bank education loan',
  'அரசு வீட்டு வசதித் திட்டம்': 'Government housing scheme',
  'சிறு தொழில் கடன்': 'Small business loan',
}

const clean = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null)

export function placeName(ta: string, lang: Lang): string {
  return lang === 'en' ? (PLACE_EN[ta.trim()] ?? ta) : ta
}

export function purposeText(app: { purpose: string; purposeEn?: string | null }, lang: Lang): string {
  if (lang === 'ta') return app.purpose
  return clean(app.purposeEn) ?? PURPOSE_EN[app.purpose.trim()] ?? app.purpose
}

// A person's name in the chosen language. In English mode the Tamil spelling is kept as a
// secondary value, because officers match names against Tamil documents.
export function personName(
  ta: string,
  en: string | null | undefined,
  lang: Lang,
): { primary: string; secondary: string | null; primaryLang: Lang } {
  const english = clean(en)
  if (lang === 'en' && english) return { primary: english, secondary: ta, primaryLang: 'en' }
  return { primary: ta, secondary: lang === 'ta' ? english : null, primaryLang: 'ta' }
}

// Village: Tamil in Tamil mode, English in English mode (falls back to Tamil if not set).
export function villageName(app: { village: string; villageEn: string }, lang: Lang): string {
  return lang === 'en' ? (clean(app.villageEn) ?? app.village) : app.village
}
