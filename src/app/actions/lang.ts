'use server'

import { cookies } from 'next/headers'
import { LANG_COOKIE, parseLang } from '@/lib/i18n'

// Saves the UI language. Used as a form action, so it also works without JavaScript; Next.js
// re-renders the current page with the new cookie in the same round trip.
export async function setLanguageAction(formData: FormData) {
  const lang = parseLang(String(formData.get('lang') ?? ''))
  ;(await cookies()).set(LANG_COOKIE, lang, {
    path: '/',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
    secure: process.env.NODE_ENV === 'production',
  })
}
