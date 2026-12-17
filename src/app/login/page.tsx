import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { HeroBackground } from '@/components/landing/hero-background'
import { LangProvider, PendingContent } from '@/components/lang-provider'
import { LanguageToggle } from '@/components/language-toggle'
import { getCurrentUser } from '@/lib/auth'
import { translator } from '@/lib/i18n'
import { landingT } from '@/lib/i18n-landing'
import { ROLE_LABELS } from '@/lib/labels'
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
  const l = landingT(lang)
  const roles = (['CLERK', 'VAO', 'RI', 'TAHSILDAR'] as const).map((r) => ROLE_LABELS[r][lang])
  return (
    <LangProvider lang={lang}>
      <main lang={lang} className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between px-5 py-4 sm:px-8">
            <Link href="/" className="flex items-baseline gap-1.5 rounded-sm" aria-label="சான்று மேசை · Saandru Desk">
              <span className="font-heading text-[17px] font-semibold tracking-tight" lang="ta">
                சான்று
              </span>
              <span className="font-mono text-[10px] text-muted">REV-103</span>
            </Link>
            <LanguageToggle label={t('shell.language')} />
          </div>
          <div className="flex flex-1 items-start px-5 pt-6 pb-12 sm:px-8 lg:items-center lg:pt-0">
            <PendingContent className="mx-auto w-full max-w-md">
              <h1 className="text-2xl font-semibold">{t('shell.product')}</h1>
              <p className="mt-1 max-w-md text-sm text-muted">{t('login.tagline')}</p>
              <LoginForm />
            </PendingContent>
          </div>
          <p className="px-5 pb-6 text-xs text-muted sm:px-8">{t('login.footer')}</p>
        </div>

        {/* Right half on wide screens: the landing page's Dark Veil background and the promise. */}
        <aside className="relative isolate hidden overflow-hidden bg-[#060809] text-white lg:flex lg:flex-col lg:justify-end">
          <HeroBackground fadeBottom={false} />
          <div className="relative p-12 xl:p-16">
            <p className="text-[13px] font-medium text-brand-200">{l('hero.eyebrow')}</p>
            <p className="mt-4 max-w-lg font-heading text-[2rem] leading-tight font-semibold tracking-tight text-balance xl:text-[2.5rem]">
              {l('hero.title1')} <span className="text-white/50">{l('hero.title2')}</span>
            </p>
            <ul className="mt-8 flex flex-wrap gap-2">
              {roles.map((r, i) => (
                <li
                  key={r}
                  className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[13px] text-white/75 backdrop-blur"
                >
                  <span className="font-mono text-[11px] text-brand-200">{i + 1}</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </main>
    </LangProvider>
  )
}
