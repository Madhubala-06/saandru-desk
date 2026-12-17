import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { LangProvider, PendingContent } from '@/components/lang-provider'
import { LanguageToggle } from '@/components/language-toggle'
import { getCurrentUser } from '@/lib/auth'
import { translator } from '@/lib/i18n'
import { getLang } from '@/lib/lang'
import { LoginForm } from './login-form'

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen" aria-busy="true" />}>
      <Login />
    </Suspense>
  )
}

async function Login() {
  const user = await getCurrentUser()
  if (user) redirect('/')
  const lang = await getLang()
  const { t } = translator(lang)
  return (
    <LangProvider lang={lang}>
      <main lang={lang} className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-5 py-4 sm:px-8">
          <span className="flex items-baseline gap-1.5">
            <span className="font-heading text-[17px] font-semibold tracking-tight" lang="ta">
              சான்று
            </span>
            <span className="font-mono text-[10px] text-muted">REV-103</span>
          </span>
          <LanguageToggle label={t('shell.language')} />
        </div>
        <div className="flex flex-1 items-start px-5 pt-6 pb-12 sm:px-8 lg:items-center lg:pt-0">
          <PendingContent className="mx-auto w-full max-w-4xl">
            <h1 className="text-2xl font-semibold">{t('shell.product')}</h1>
            <p className="mt-1 max-w-md text-sm text-muted">{t('login.tagline')}</p>
            <LoginForm />
          </PendingContent>
        </div>
        <p className="px-5 pb-6 text-xs text-muted sm:px-8">{t('login.footer')}</p>
      </main>
    </LangProvider>
  )
}
