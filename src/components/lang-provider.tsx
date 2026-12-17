'use client'

import { createContext, useContext, useEffect, useMemo, useOptimistic, useTransition, type ReactNode } from 'react'
import { setLanguageAction } from '@/app/actions/lang'
import { LANG_COOKIE, translator, type Lang, type Translator } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const LangContext = createContext<Translator>(translator('ta'))

type LangSwitch = { shown: Lang; pending: boolean; switchTo: (next: Lang) => void }
const SwitchContext = createContext<LangSwitch>({ shown: 'ta', pending: false, switchTo: () => {} })

// Gives client components the UI language read from the cookie on the server, keeps <html lang>
// in sync (the root layout is static and always starts as Tamil), and owns the language switch.
//
// Switching: the toggle moves at once (useOptimistic), the cookie is written in the browser so
// any navigation started meanwhile already uses the new language, and the server action saves
// it and returns the page re-rendered in the new language in the same round trip (a cookie set
// in a server action also clears the client router cache, so no other page shows the old
// language). Until the new page arrives the content is dimmed slightly (PendingContent).
export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => translator(lang), [lang])
  const [shown, setShown] = useOptimistic(lang)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const switcher = useMemo<LangSwitch>(
    () => ({
      shown,
      pending,
      switchTo(next) {
        if (next === shown) return
        startTransition(async () => {
          setShown(next)
          const secure = location.protocol === 'https:' ? '; secure' : ''
          document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${secure}`
          const form = new FormData()
          form.set('lang', next)
          await setLanguageAction(form)
        })
      },
    }),
    [shown, pending, setShown],
  )

  return (
    <LangContext.Provider value={value}>
      <SwitchContext.Provider value={switcher}>{children}</SwitchContext.Provider>
    </LangContext.Provider>
  )
}

export function useT() {
  return useContext(LangContext)
}

export function useLangSwitch() {
  return useContext(SwitchContext)
}

// Wraps the main content: dims it a little while the page is re-rendered in the new language.
export function PendingContent({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useLangSwitch()
  const { t } = useT()
  return (
    <>
      <div
        aria-busy={pending || undefined}
        className={cn('transition-opacity duration-150', pending && 'opacity-55', className)}
      >
        {children}
      </div>
      <span role="status" className="sr-only">
        {pending ? t('shell.switching') : ''}
      </span>
    </>
  )
}
