'use client'

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { translator, type Lang, type Translator } from '@/lib/i18n'

const LangContext = createContext<Translator>(translator('ta'))

// Gives client components the UI language read from the cookie on the server, and keeps
// <html lang> in sync (the root layout is static and always starts as Tamil).
export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => translator(lang), [lang])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useT() {
  return useContext(LangContext)
}
