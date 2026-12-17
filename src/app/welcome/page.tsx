import { Suspense, type ReactNode } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { demoSignInAction } from '@/app/actions/auth'
import { QueuePreview } from '@/components/landing/queue-preview'
import { SignInButton } from '@/components/landing/sign-in-button'
import { WorkflowStepper } from '@/components/landing/workflow-stepper'
import { LangProvider, PendingContent } from '@/components/lang-provider'
import { LanguageToggle } from '@/components/language-toggle'
import { RewriteDiff } from '@/components/react-bits/rewrite-diff'
import { buttonVariants } from '@/components/ui/button'
import { translator, type Lang } from '@/lib/i18n'
import { landingT, type LandingKey } from '@/lib/i18n-landing'
import { ROLE_LABELS } from '@/lib/labels'
import { getLang } from '@/lib/lang'
import { cn } from '@/lib/utils'
import type { Role } from '@/lib/workflow'

// Public landing page. Signed-out visitors to "/" are shown this page by src/proxy.ts (the URL
// stays "/"); signed-in officers get their queue. Everything is rendered on the server and cached
// per language; the only client JavaScript is the language toggle, the step tabs and the
// "Signing in…" state of the demo buttons. No database access until a demo button is pressed.

const DESCRIPTION =
  'Tamil-first workflow for Tamil Nadu taluk offices handling Income Certificate (REV-103) applications. The Clerk, VAO, Revenue Inspector and Tahsildar share one queue sorted by the 15-day limit; AI drafts, the officer decides.'

export const metadata: Metadata = {
  title: 'Saandru Desk · சான்று மேசை: income certificates decided within 15 days',
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: 'Saandru Desk · சான்று மேசை',
    title: 'Saandru Desk: income certificates decided within 15 days',
    description: DESCRIPTION,
    locale: 'ta_IN',
    alternateLocale: ['en_IN'],
  },
  twitter: {
    card: 'summary',
    title: 'Saandru Desk: income certificates decided within 15 days',
    description: DESCRIPTION,
  },
}

const GITHUB = 'https://github.com/Madhubala-06/saandru-desk'
const DEMO_PASSWORD = 'Demo@1234'
const DEMO: { role: Role; email: string }[] = [
  { role: 'CLERK', email: 'clerk@demo.in' },
  { role: 'VAO', email: 'vao@demo.in' },
  { role: 'RI', email: 'ri@demo.in' },
  { role: 'TAHSILDAR', email: 'tahsildar@demo.in' },
]
const STEP_ROLES: Role[] = ['CLERK', 'VAO', 'RI', 'TAHSILDAR']

// The step 4 letter for Fathima B. in the demo data (prisma/seed.ts): the drafted letter and the
// text the Tahsildar finally sent.
const LETTER_DRAFT =
  'அன்புள்ள பாத்திமா பீ.,\n\nதங்கள் வருமானச் சான்றிதழ் விண்ணப்பம் தொடர்பாக, தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.72,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. இ-சேவை இணையதளத்தில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.'
const LETTER_FINAL =
  'அன்புள்ள பாத்திமா பீ.,\n\nதங்கள் விண்ணப்பம் பரிசீலிக்கப்பட்டது. கள ஆய்வின்படி தங்கள் குடும்ப ஆண்டு வருமானம் ரூ.72,000 எனச் சான்றிதழ் வழங்கப்பட்டுள்ளது. மகளின் கல்வி உதவித்தொகைக்கு இ-சேவையில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.'

export default function WelcomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <Welcome />
    </Suspense>
  )
}

async function Welcome() {
  const lang = await getLang()
  return (
    <LangProvider lang={lang}>
      <Landing lang={lang} />
    </LangProvider>
  )
}

async function Landing({ lang }: { lang: Lang }) {
  'use cache'
  const l = landingT(lang)
  const ta = lang === 'ta'

  return (
    <div lang={lang} className="landing min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm"
      >
        {l('skip')}
      </a>
      <TopBar lang={lang} />
      <PendingContent>
        <main id="main">
          {/* Hero */}
          <section className="mx-auto max-w-6xl px-5 pt-12 sm:px-8 sm:pt-20 lg:pt-24">
            <p className="flex items-center gap-2 text-[13px] text-muted">
              <span className="size-1.5 rounded-full bg-brand-600" aria-hidden />
              {l('hero.eyebrow')}
            </p>
            <h1
              className={cn(
                'mt-5 max-w-4xl font-semibold text-balance',
                ta
                  ? 'text-[1.75rem] leading-[1.35] sm:text-[2.375rem] sm:leading-[1.3] lg:text-[2.75rem]'
                  : 'text-[2.25rem] leading-[1.08] tracking-[-0.03em] sm:text-5xl lg:text-[3.75rem] lg:leading-[1.04]',
              )}
            >
              {l('hero.title1')} <span className="text-zinc-400">{l('hero.title2')}</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base text-muted sm:mt-6 sm:text-lg sm:leading-relaxed">{l('hero.sub')}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href="#try" className={cn(buttonVariants({ size: 'lg' }), 'sm:min-w-40')}>
                {l('hero.try')}
              </a>
              <a href="#how" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'sm:min-w-40')}>
                {l('hero.how')}
              </a>
            </div>
            <p className="mt-3 text-[13px] text-muted">{l('hero.note')}</p>
          </section>

          <figure className="mx-auto mt-12 max-w-6xl px-3 pb-16 sm:mt-16 sm:px-8 sm:pb-24">
            <QueuePreview lang={lang} />
            <figcaption className="mt-3 px-2 text-[13px] text-muted sm:px-0">{l('hero.caption')}</figcaption>
          </figure>

          {/* The problem */}
          <Section id="problem" label={l('problem.label')} title={l('problem.title')} intro={l('problem.intro')} split>
            <dl className="border-b border-line">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="reveal grid gap-1 border-t border-line py-5 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-6"
                >
                  <dt className="font-heading text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
                    {l(`problem.${n}.key` as LandingKey)}
                  </dt>
                  <dd>
                    <span className="block font-medium">{l(`problem.${n}.title` as LandingKey)}</span>
                    <span className="mt-1 block text-[15px] leading-relaxed text-muted">
                      {l(`problem.${n}.text` as LandingKey)}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          {/* How it works */}
          <Section id="how" label={l('how.label')} title={l('how.title')} intro={l('how.intro')}>
            <div className="reveal">
              <WorkflowStepper
                steps={STEP_ROLES.map((role, i) => ({
                  name: l(`how.${i + 1}.name` as LandingKey),
                  role: ROLE_LABELS[role][lang],
                  does: l(`how.${i + 1}.does` as LandingKey),
                  ai: l(`how.${i + 1}.ai` as LandingKey),
                  rules: l(`how.${i + 1}.rules` as LandingKey),
                }))}
                labels={{
                  list: l('how.list'),
                  step: STEP_ROLES.map((_, i) => l('how.step', { n: i + 1 })),
                  does: l('how.does'),
                  ai: l('how.ai'),
                  rules: l('how.rules'),
                }}
              />
              <p className="mt-4 text-[13px] text-muted lg:ml-[20.5rem]">{l('how.return')}</p>
            </div>
          </Section>

          {/* AI suggests, the officer decides */}
          <Section id="ai" label={l('ai.label')} title={l('ai.title')} intro={l('ai.intro')}>
            <div className="reveal">
              <p className="text-sm font-medium">{l('ai.example')}</p>
              <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-muted">{l('ai.context')}</p>
              <div className="mt-4 overflow-hidden rounded-md border border-line">
                <div className="grid lg:grid-cols-2">
                  <div className="border-b border-line lg:border-r lg:border-b-0">
                    <PaneHead>
                      <span className="font-medium">{l('ai.suggestion')}</span>
                      <Chip>{l('ai.source')}</Chip>
                      {!ta && <Chip>{l('ai.inTamil')}</Chip>}
                    </PaneHead>
                    <p
                      lang="ta"
                      className="px-4 py-4 text-[15px] leading-[1.75] whitespace-pre-wrap text-zinc-600 sm:px-5"
                    >
                      {LETTER_DRAFT}
                    </p>
                  </div>
                  <div>
                    <PaneHead>
                      <span className="font-medium">{l('ai.final')}</span>
                      <span className="ml-auto flex items-center gap-2 text-xs text-muted">
                        <span className="rounded-xs bg-red-50 px-1 text-red-800 line-through decoration-red-400/70">
                          {l('ai.removed')}
                        </span>
                        <span className="rounded-xs bg-green-50 px-1 text-green-900">{l('ai.added')}</span>
                      </span>
                    </PaneHead>
                    <RewriteDiff
                      original={LETTER_DRAFT}
                      revised={LETTER_FINAL}
                      labels={{ removed: l('ai.removed'), added: l('ai.added') }}
                      className="px-4 py-4 text-[15px] leading-[1.75] sm:px-5"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1 border-t border-line bg-surface px-4 py-2.5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <span>{l('ai.saved')}</span>
                  <span className="font-mono">REV-103 · {ta ? 'வரலாறு' : 'History'}</span>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">{l('ai.sourceNote')}</p>
            </div>

            <h3 className="reveal mt-14 text-[15px] font-semibold">{l('ai.safeguards')}</h3>
            <ul className="mt-4 border-b border-line">
              {[1, 2, 3, 4, 5].map((n) => (
                <li
                  key={n}
                  className="reveal grid gap-1 border-t border-line py-4 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-8"
                >
                  <span className="flex items-baseline gap-3 font-medium">
                    <span className="font-mono text-[11px] text-brand-700 tabular-nums">0{n}</span>
                    {l(`ai.s${n}.title` as LandingKey)}
                  </span>
                  <span className="text-[15px] leading-relaxed text-muted max-md:pl-[1.9rem]">
                    {l(`ai.s${n}.text` as LandingKey)}
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          {/* Impact */}
          <Section id="impact" label={l('impact.label')} title={l('impact.title')}>
            <p className="reveal -mt-4 mb-8 max-w-2xl border-l-2 border-amber-400 py-0.5 pl-3 text-[15px]">
              {l('impact.note')}
            </p>
            <div className="reveal">
              <div
                aria-hidden
                className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_minmax(0,1fr)] gap-6 border-b border-line pb-2 text-xs font-medium text-muted md:grid"
              >
                <span>{l('impact.colMeasure')}</span>
                <span>{l('impact.colSource')}</span>
                <span>{l('impact.colGood')}</span>
              </div>
              <ul className="divide-y divide-line border-b border-line max-md:border-t">
                {[1, 2, 3, 4, 5].map((n) => (
                  <li
                    key={n}
                    className="grid gap-1 py-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_minmax(0,1fr)] md:gap-6"
                  >
                    <span className="font-medium">{l(`impact.${n}.measure` as LandingKey)}</span>
                    <span className="text-[15px] text-muted">
                      <span className="md:sr-only">{l('impact.colSource')}: </span>
                      {l(`impact.${n}.source` as LandingKey)}
                    </span>
                    <span className="text-[15px] text-muted md:text-ink">
                      <span className="md:sr-only">{l('impact.colGood')}: </span>
                      {l(`impact.${n}.good` as LandingKey)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] text-muted">{l('impact.live')}</p>
            </div>

            <div className="reveal mt-14 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-12">
              <div>
                <h3 className="text-[15px] font-semibold">{l('pilot.title')}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{l('pilot.text')}</p>
              </div>
              <PilotPlan l={l} />
            </div>
          </Section>

          {/* Try it as any role */}
          <Section id="try" label={l('try.label')} title={l('try.title')} intro={l('try.path')} tone="surface">
            <ol className="reveal border-y border-line">
              {DEMO.map((d, i) => {
                const role = ROLE_LABELS[d.role][lang]
                return (
                  <li
                    key={d.role}
                    className="grid gap-3 border-line py-5 not-first:border-t md:grid-cols-[15rem_minmax(0,1fr)_auto] md:items-center md:gap-8"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[11px] text-muted tabular-nums">0{i + 1}</span>
                      <span className="flex min-w-0 flex-col">
                        <span className="font-semibold">{role}</span>
                        <span className="font-mono text-[12px] text-muted">{d.email}</span>
                      </span>
                    </div>
                    <p className="text-[15px] leading-relaxed text-muted md:text-ink">
                      {l(`try.${d.role}` as LandingKey)}
                    </p>
                    <form action={demoSignInAction}>
                      <input type="hidden" name="email" value={d.email} />
                      <input type="hidden" name="password" value={DEMO_PASSWORD} />
                      <SignInButton
                        label={l('try.button')}
                        pendingLabel={l('try.pending')}
                        ariaLabel={l('try.buttonFor', { role })}
                        primary={i === 0}
                      />
                    </form>
                  </li>
                )
              })}
            </ol>
            <p className="mt-4 text-[13px] text-muted">
              {l('try.password')} <code className="font-mono text-ink">{DEMO_PASSWORD}</code>. {l('try.switch')}
            </p>
          </Section>

          {/* Built with */}
          <Section id="built" label={l('built.label')} title={l('built.title')} hideTitle compact>
            <ul className="reveal grid gap-x-8 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ['Next.js 16', l('built.next')],
                ['PostgreSQL · Prisma', l('built.db')],
                ['Gemini', l('built.gemini')],
                ['shadcn/ui · Radix', l('built.shadcn')],
                ['React Bits', l('built.bits')],
              ].map(([name, note]) => (
                <li key={name} className="border-t border-line py-4">
                  <span className="block font-medium" lang="en">
                    {name}
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{note}</span>
                </li>
              ))}
            </ul>
            <p className="reveal mt-8 max-w-2xl text-[15px] leading-relaxed">{l('built.note')}</p>
          </Section>
        </main>

        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-[13px] text-muted sm:px-8 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-1">
              <span className="flex items-baseline gap-1.5 text-ink">
                <span className="font-heading text-[15px] font-semibold" lang="ta">
                  சான்று மேசை
                </span>
                <span lang="en">Saandru Desk</span>
              </span>
              <span>{l('footer.demo')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href={GITHUB} className="inline-flex items-center gap-1 hover:text-ink">
                {l('footer.source')} <ArrowUpRight size={13} aria-hidden />
              </a>
              <span>
                {l('footer.by')} <span className="text-ink">Madhubala Esakkipandi</span>
              </span>
            </div>
          </div>
        </footer>
      </PendingContent>
    </div>
  )
}

function TopBar({ lang }: { lang: Lang }) {
  const l = landingT(lang)
  const { t } = translator(lang)
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-baseline gap-1.5 rounded-sm"
          aria-label="சான்று மேசை · Saandru Desk"
        >
          <span className="font-heading text-[17px] font-semibold tracking-tight" lang="ta">
            சான்று
          </span>
          <span className="hidden font-mono text-[10px] text-muted sm:inline">REV-103</span>
        </Link>
        <nav aria-label={l('nav.label')} className="ml-6 hidden items-center gap-1 md:flex">
          {(
            [
              ['#how', l('nav.how')],
              ['#ai', l('nav.ai')],
              ['#impact', l('nav.impact')],
            ] as const
          ).map(([href, label]) => (
            <a key={href} href={href} className="rounded-md px-2.5 py-1.5 text-[13px] text-muted hover:text-ink">
              {label}
            </a>
          ))}
          <a
            href={GITHUB}
            className="inline-flex items-center gap-0.5 rounded-md px-2.5 py-1.5 text-[13px] text-muted hover:text-ink"
          >
            {l('nav.github')}
            <ArrowUpRight size={12} aria-hidden />
          </a>
        </nav>
        <LanguageToggle label={t('shell.language')} className="ml-auto shrink-0" />
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'shrink-0 max-sm:px-2')}
          lang={lang}
        >
          {l('nav.signIn')}
        </Link>
      </div>
    </header>
  )
}

function Section({
  id,
  label,
  title,
  intro,
  split = false,
  hideTitle = false,
  compact = false,
  tone,
  children,
}: {
  id: string
  label: string
  title: string
  intro?: string
  split?: boolean
  hideTitle?: boolean
  compact?: boolean
  tone?: 'surface'
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className={cn('scroll-mt-14 border-t border-line', tone === 'surface' && 'bg-surface')}
    >
      <div
        className={cn(
          'mx-auto max-w-6xl px-5 sm:px-8',
          compact ? 'py-12 sm:py-16' : 'py-16 sm:py-24',
          split && 'lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16',
        )}
      >
        <div className={cn('reveal max-w-2xl', split && 'lg:sticky lg:top-24 lg:self-start')}>
          <p className="text-[13px] font-medium text-brand-700" aria-hidden={hideTitle || undefined}>
            {label}
          </p>
          <h2
            id={`${id}-h`}
            className={cn(
              'mt-2 text-[1.625rem] leading-tight font-semibold tracking-tight sm:text-[2rem]',
              hideTitle && 'sr-only',
            )}
          >
            {title}
          </h2>
          {intro && <p className="mt-3 text-[15px] leading-relaxed text-muted sm:text-base">{intro}</p>}
        </div>
        <div className={cn(hideTitle ? 'mt-6' : 'mt-10 sm:mt-12', split && 'lg:mt-0')}>{children}</div>
      </div>
    </section>
  )
}

function PaneHead({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-2 border-b border-line px-4 py-2 text-[13px] sm:px-5">
      {children}
    </div>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-xs border border-line bg-surface px-1.5 text-[11px] leading-5 text-muted">{children}</span>
  )
}

// Two taluks over 8 weeks: both carry on as today for 4 weeks, then only the pilot taluk uses the app.
function PilotPlan({ l }: { l: ReturnType<typeof landingT> }) {
  const rows = [
    { name: l('pilot.pilot'), during: l('pilot.during'), pilot: true },
    { name: l('pilot.compare'), during: l('pilot.same'), pilot: false },
  ]
  return (
    <div className="flex flex-col gap-3 self-center">
      {rows.map((r) => (
        <div key={r.name} className="grid gap-1.5 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-center sm:gap-4">
          <span className="text-[13px] font-medium">{r.name}</span>
          <div className="grid grid-cols-2 gap-1 text-[12px] leading-snug">
            <span className="rounded-sm border border-line bg-surface px-2.5 py-2 text-muted">{l('pilot.before')}</span>
            <span
              className={cn(
                'rounded-sm border px-2.5 py-2',
                r.pilot
                  ? 'border-brand-300 bg-brand-50 font-medium text-brand-800'
                  : 'border-line bg-surface text-muted',
              )}
            >
              {r.during}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
