import 'server-only'
import { cookies } from 'next/headers'
import { LANG_COOKIE, parseLang, translator, type Lang } from './i18n'

// The UI language from the cookie (Tamil when unset). Call inside a <Suspense> boundary.
export async function getLang(): Promise<Lang> {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value)
}

export async function getTranslator() {
  return translator(await getLang())
}
