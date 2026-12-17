import { Suspense, type ReactNode } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, Check, EyeOff, History, Pointer, ServerCog, SplitSquareHorizontal } from 'lucide-react'
import { demoSignInAction } from '@/app/actions/auth'
import { HeroBackground } from '@/components/landing/hero-background'
import {
  HeroHeadline,
  PreviewTilt,
  PrimaryCta,
  Reveal,
  RoleRotator,
  ScrollRefresh,
  StackLoop,
  Stat,
  Statement,
  WorkflowStack,
} from '@/components/landing/fx'
import { QueuePreview } from '@/components/landing/queue-preview'
import { SignInButton } from '@/components/landing/sign-in-button'
import { DecisionSnippet, DocCheckSnippet, FieldSnippet, ReviewSnippet } from '@/components/landing/step-snippets'
import { LangProvider, PendingContent } from '@/components/lang-provider'
import { LanguageToggle } from '@/components/language-toggle'
import PillNav from '@/components/react-bits/pill-nav'
import { RewriteDiff } from '@/components/react-bits/rewrite-diff'
import SpotlightCard from '@/components/react-bits/spotlight-card'
import { translator, type Lang } from '@/lib/i18n'
import { landingT, type LandingKey } from '@/lib/i18n-landing'
import { ROLE_LABELS } from '@/lib/labels'
import { getLang } from '@/lib/lang'
import { cn } from '@/lib/utils'
import type { Role } from '@/lib/workflow'

// Public landing page. Signed-out visitors to "/" are shown this page by src/proxy.ts (the URL
// stays "/"); signed-in officers get their queue. The page is rendered on the server and cached
// per language. Motion comes from free React Bits components in components/landing/fx.tsx; the
// WebGL background loads only on wide screens without reduced motion. No database access until a
// demo button is pressed.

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
const STACK = [
  'Next.js 16',
  'React 19',
  'PostgreSQL',
  'Prisma',
  'Gemini',
  'shadcn/ui',
  'Radix UI',
  'React Bits',
  'Tailwind CSS',
]

// The step 4 letter for Fathima B. in the demo data (prisma/seed.ts): the drafted letter and the
// text the Tahsildar finally sent.
const LETTER_DRAFT =
  'அன்புள்ள பாத்திமா பீ.,\n\nதங்கள் வருமானச் சான்றிதழ் விண்ணப்பம் தொடர்பாக, தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.72,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. இ-சேவை இணையதளத்தில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.'
const LETTER_FINAL =
  'அன்புள்ள பாத்திமா பீ.,\n\nதங்கள் விண்ணப்பம் பரிசீலிக்கப்பட்டது. கள ஆய்வின்படி தங்கள் குடும்ப ஆண்டு வருமானம் ரூ.72,000 எனச் சான்றிதழ் வழங்கப்பட்டுள்ளது. மகளின் கல்வி உதவித்தொகைக்கு இ-சேவையில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.'

export default function WelcomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#060809]" aria-busy="true" />}>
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
  const roles = STEP_ROLES.map((r) => ROLE_LABELS[r][lang])
  const snippets = [DocCheckSnippet, FieldSnippet, ReviewSnippet, DecisionSnippet]

  return (
    <div lang={lang} className="landing min-h-screen bg-[#060809] text-white antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:text-ink"
      >
        {l('skip')}
      </a>
      <TopBar lang={lang} />
      <ScrollRefresh />
      <PendingContent>
        <main id="main">
          {/* Hero */}
          <section className="relative isolate overflow-hidden pt-28 pb-10 sm:pt-36">
            <HeroBackground />
            <div className="relative mx-auto max-w-5xl px-5 text-center sm:px-8">
              <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[12px] text-white/75 backdrop-blur">
                <span className="relative flex size-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-brand-300/70" />
                  <span className="relative size-1.5 rounded-full bg-brand-300" />
                </span>
                {l('hero.eyebrow')}
              </p>
              <HeroHeadline
                line1={l('hero.title1')}
                line2={l('hero.title2')}
                className={cn(
                  'mt-6 flex flex-col items-center font-semibold',
                  ta
                    ? 'text-[1.75rem] leading-[1.35] sm:text-[2.5rem] lg:text-[2.875rem]'
                    : 'text-[2.375rem] leading-[1.06] tracking-[-0.035em] sm:text-6xl lg:text-[4.5rem]',
                )}
              />
              <div className="mt-6">
                <RoleRotator prefix={l('hero.for')} roles={roles} />
              </div>
              <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-white/55 sm:text-base">
                {l('hero.lead')}
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <PrimaryCta href="#try">{l('hero.try')}</PrimaryCta>
                <a
                  href="#how"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-5 text-[15px] font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {l('hero.how')} <span aria-hidden>→</span>
                </a>
              </div>
              <p className="mt-4 text-[13px] text-white/40">{l('hero.note')}</p>
            </div>

            <div className="relative mx-auto mt-14 max-w-6xl px-3 sm:mt-20 sm:px-8">
              <div className="absolute inset-x-10 -top-10 h-40 rounded-full bg-brand-500/25 blur-3xl" aria-hidden />
              <PreviewTilt label={l('hero.caption')}>
                <QueuePreview lang={lang} />
              </PreviewTilt>
              <p className="mt-4 text-center text-[13px] text-white/40">{l('hero.caption')}</p>
            </div>
          </section>

          {/* The problem */}
          <Section id="problem" label={l('problem.label')} title={l('problem.title')}>
            <Statement
              text={l('problem.statement')}
              className={cn(
                'max-w-4xl font-heading font-semibold text-white',
                ta ? 'text-2xl leading-snug sm:text-[2.25rem]' : 'text-3xl leading-tight tracking-tight sm:text-5xl',
              )}
            />
            <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 lg:grid-cols-4">
              {(
                [
                  [15, 'stat.limit'],
                  [4, 'stat.steps'],
                  [4, 'stat.roles'],
                  [15, 'stat.files'],
                ] as const
              ).map(([n, key]) => (
                <div key={key} className="flex flex-col gap-2 bg-[#0a0e0f] p-5 sm:p-7">
                  <dt className="order-2 text-[13px] leading-snug text-white/55">{l(key)}</dt>
                  <dd className="order-1 font-semibold tracking-tight text-white">
                    <Stat value={n} />
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {[2, 3, 4, 1].map((n) => (
                <Reveal key={n}>
                  <div className="landing-card h-full rounded-2xl p-6">
                    <div className="text-[13px] font-medium text-brand-300">{l(`problem.${n}.key` as LandingKey)}</div>
                    <div className="mt-2 text-lg font-semibold">{l(`problem.${n}.title` as LandingKey)}</div>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-white/60">
                      {l(`problem.${n}.text` as LandingKey)}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </Section>

          {/* How it works */}
          <Section id="how" label={l('how.label')} title={l('how.title')} intro={l('how.intro')}>
            <WorkflowStack
              cards={STEP_ROLES.map((role, i) => {
                const Snippet = snippets[i]
                return (
                  <div
                    key={role}
                    className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-full border border-brand-300/40 bg-brand-500/15 font-mono text-sm text-brand-200">
                          {i + 1}
                        </span>
                        <span className="text-[13px] text-white/50">{l('how.step', { n: i + 1 })}</span>
                      </div>
                      <h3 className="mt-4 text-2xl font-semibold sm:text-[1.75rem]">
                        {l(`how.${i + 1}.name` as LandingKey)}
                      </h3>
                      <p className="text-[15px] text-brand-200">{ROLE_LABELS[role][lang]}</p>
                      <dl className="mt-5 flex flex-col gap-4 text-[15px] leading-relaxed">
                        <div>
                          <dt className="text-[12px] font-medium tracking-wide text-white/45 uppercase">
                            {l('how.does')}
                          </dt>
                          <dd className="mt-1 text-white/85">{l(`how.${i + 1}.does` as LandingKey)}</dd>
                        </div>
                        <div className="rounded-xl border border-brand-300/20 bg-brand-500/10 p-3.5">
                          <dt className="flex items-center gap-2 text-[12px] font-medium tracking-wide text-brand-200 uppercase">
                            <span className="rounded-xs border border-brand-300/40 px-1 font-mono text-[10px] normal-case">
                              AI
                            </span>
                            {l('how.ai')}
                          </dt>
                          <dd className="mt-1 text-white/85">{l(`how.${i + 1}.ai` as LandingKey)}</dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-medium tracking-wide text-white/45 uppercase">
                            {l('how.rules')}
                          </dt>
                          <dd className="mt-1 text-white/70">{l(`how.${i + 1}.rules` as LandingKey)}</dd>
                        </div>
                      </dl>
                    </div>
                    <Snippet lang={lang} />
                  </div>
                )
              })}
            />
            <p className="mt-6 text-center text-[13px] text-white/45">{l('how.return')}</p>
          </Section>

          {/* AI suggests, the officer decides */}
          <Section id="ai" label={l('ai.label')} title={l('ai.title')} intro={l('ai.intro')}>
            <div className="grid gap-4 lg:grid-cols-4">
              <Spot className="lg:col-span-2 lg:row-span-2">
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="font-medium text-white">{l('ai.example')}</span>
                  <Chip>{l('ai.source')}</Chip>
                  {!ta && <Chip>{l('ai.inTamil')}</Chip>}
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-white/55">{l('ai.context')}</p>
                <div className="mt-4 rounded-xl bg-[#fbfbf8] p-4 text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 text-[12px] text-muted">
                    <span>
                      {l('ai.suggestion')} → {l('ai.final')}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="rounded-xs bg-red-50 px-1 text-red-800 line-through decoration-red-400/70">
                        {l('ai.removed')}
                      </span>
                      <span className="rounded-xs bg-green-50 px-1 text-green-900">{l('ai.added')}</span>
                    </span>
                  </div>
                  <RewriteDiff
                    original={LETTER_DRAFT}
                    revised={LETTER_FINAL}
                    labels={{ removed: l('ai.removed'), added: l('ai.added') }}
                    className="text-[15px] leading-[1.8]"
                  />
                </div>
                <p className="mt-3 text-[12px] text-white/45">
                  {l('ai.saved')} · {l('ai.sourceNote')}
                </p>
              </Spot>
              {(
                [
                  [1, Check],
                  [2, EyeOff],
                  [3, ServerCog],
                  [4, History],
                  [5, Pointer],
                  [6, SplitSquareHorizontal],
                ] as const
              ).map(([n, Icon]) => (
                <Spot key={n} className={cn(n >= 5 && 'lg:col-span-2')}>
                  <Icon size={18} className="text-brand-300" aria-hidden />
                  <h3 className="mt-3 font-semibold">{l(`ai.s${n}.title` as LandingKey)}</h3>
                  <p className="mt-1 text-[14px] leading-relaxed text-white/60">{l(`ai.s${n}.text` as LandingKey)}</p>
                </Spot>
              ))}
            </div>
          </Section>

          {/* Impact */}
          <Section id="impact" label={l('impact.label')} title={l('impact.title')}>
            <Reveal>
              <p className="-mt-4 mb-10 inline-flex max-w-2xl items-start gap-2 rounded-lg border border-amber-300/25 bg-amber-300/10 px-3.5 py-2.5 text-[15px] text-amber-100">
                {l('impact.note')}
              </p>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  [1, 'impact.stat.taluk'],
                  [4, 'impact.stat.weeks'],
                  [5, 'impact.stat.measures'],
                ] as const
              ).map(([n, key]) => (
                <div key={key} className="landing-card rounded-2xl p-6">
                  <div className="font-semibold tracking-tight">
                    <Stat value={n} size={48} />
                  </div>
                  <div className="mt-2 text-[13px] leading-snug text-white/55">{l(key)}</div>
                </div>
              ))}
            </div>
            <Reveal className="mt-10">
              <div className="overflow-hidden rounded-2xl border border-white/10">
                <div
                  aria-hidden
                  className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_minmax(0,1fr)] gap-6 border-b border-white/10 bg-white/[0.03] px-6 py-3 text-[12px] font-medium tracking-wide text-white/45 uppercase md:grid"
                >
                  <span>{l('impact.colMeasure')}</span>
                  <span>{l('impact.colSource')}</span>
                  <span>{l('impact.colGood')}</span>
                </div>
                <ul className="divide-y divide-white/10">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <li
                      key={n}
                      className="grid gap-1 px-5 py-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_minmax(0,1fr)] md:gap-6 md:px-6"
                    >
                      <span className="font-medium">{l(`impact.${n}.measure` as LandingKey)}</span>
                      <span className="text-[15px] text-white/55">
                        <span className="md:sr-only">{l('impact.colSource')}: </span>
                        {l(`impact.${n}.source` as LandingKey)}
                      </span>
                      <span className="text-[15px] text-brand-200">
                        <span className="text-white/55 md:sr-only">{l('impact.colGood')}: </span>
                        {l(`impact.${n}.good` as LandingKey)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-3 text-[13px] text-white/45">{l('impact.live')}</p>
            </Reveal>
            <Reveal className="mt-14">
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-12">
                <div>
                  <h3 className="text-lg font-semibold">{l('pilot.title')}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/60">{l('pilot.text')}</p>
                </div>
                <PilotPlan l={l} />
              </div>
            </Reveal>
          </Section>

          {/* Try it as any role */}
          <Section id="try" label={l('try.label')} title={l('try.title')} intro={l('try.path')}>
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {DEMO.map((d, i) => {
                const role = ROLE_LABELS[d.role][lang]
                return (
                  <li key={d.role} className="flex">
                    <Spot className={cn('flex w-full flex-col', i === 0 && 'border-brand-300/40!')}>
                      <div className="flex items-center justify-between">
                        <span className="flex size-8 items-center justify-center rounded-full border border-white/15 font-mono text-[13px] text-white/70">
                          {i + 1}
                        </span>
                        {i === 0 && (
                          <span className="rounded-full bg-brand-500/20 px-2.5 py-0.5 text-[12px] font-medium text-brand-100">
                            {l('try.start')}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-5 text-lg font-semibold">{role}</h3>
                      <p className="font-mono text-[12px] text-white/45">{d.email}</p>
                      <p className="mt-3 flex-1 text-[14px] leading-relaxed text-white/65">
                        {l(`try.${d.role}` as LandingKey)}
                      </p>
                      <form action={demoSignInAction} className="mt-5">
                        <input type="hidden" name="email" value={d.email} />
                        <input type="hidden" name="password" value={DEMO_PASSWORD} />
                        <SignInButton
                          label={l('try.button')}
                          pendingLabel={l('try.pending')}
                          ariaLabel={l('try.buttonFor', { role })}
                          primary={i === 0}
                          tone="dark"
                        />
                      </form>
                    </Spot>
                  </li>
                )
              })}
            </ol>
            <p className="mt-5 text-[13px] text-white/45">
              {l('try.password')} <code className="font-mono text-white/80">{DEMO_PASSWORD}</code>. {l('try.switch')}
            </p>
          </Section>

          {/* Built with */}
          <section id="built" aria-labelledby="built-h" className="border-t border-white/10 py-16 sm:py-20">
            <div className="mx-auto max-w-6xl px-5 sm:px-8">
              <h2 id="built-h" className="text-[13px] font-medium text-brand-300">
                {l('built.title')}
              </h2>
            </div>
            <div className="mt-8">
              <StackLoop items={STACK} label={l('built.loop')} />
            </div>
            <div className="mx-auto mt-10 max-w-6xl px-5 sm:px-8">
              <p className="max-w-2xl text-[17px] leading-relaxed text-white/80">{l('built.note')}</p>
            </div>
          </section>
        </main>

        <footer className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-[13px] text-white/50 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-1">
              <span className="flex items-baseline gap-1.5 text-white">
                <span className="font-heading text-[15px] font-semibold" lang="ta">
                  சான்று மேசை
                </span>
                <span lang="en">Saandru Desk</span>
              </span>
              <span>{l('footer.demo')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href={GITHUB} className="inline-flex items-center gap-1 hover:text-white">
                {l('footer.source')} <ArrowUpRight size={13} aria-hidden />
              </a>
              <span>
                {l('footer.by')} <span className="text-white">Madhubala Esakkipandi</span>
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
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-[#060809]/60 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-baseline gap-1.5 rounded-sm"
          aria-label="சான்று மேசை · Saandru Desk"
        >
          <span className="font-heading text-[18px] font-semibold tracking-tight text-white" lang="ta">
            சான்று
          </span>
          <span className="hidden font-mono text-[10px] text-white/45 sm:inline">REV-103</span>
        </Link>
        <div className="ml-4 hidden lg:block">
          <PillNav
            theme="dark"
            size="sm"
            surface="glass"
            layout="joined"
            itemStyle="plain"
            hoverEffect="glide"
            indicator="none"
            collapse="never"
            ariaLabel={l('nav.label')}
            items={[
              { label: l('nav.how'), href: '#how' },
              { label: l('nav.ai'), href: '#ai' },
              { label: l('nav.impact'), href: '#impact' },
              { label: `${l('nav.github')} ↗`, href: GITHUB },
            ]}
          />
        </div>
        <LanguageToggle label={t('shell.language')} className="ml-auto shrink-0" tone="dark" />
        <Link
          href="/login"
          className="inline-flex min-h-9 shrink-0 items-center rounded-md bg-white px-2.5 text-[13px] font-medium text-zinc-950 transition-colors hover:bg-white/85 sm:px-3.5"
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
  children,
}: {
  id: string
  label: string
  title: string
  intro?: string
  children: ReactNode
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-16 border-t border-white/10">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <Reveal className="mb-12 max-w-3xl sm:mb-14">
          <p className="text-[13px] font-medium text-brand-300">{label}</p>
          <h2
            id={`${id}-h`}
            className="mt-3 text-[1.875rem] leading-tight font-semibold tracking-tight text-white sm:text-[2.75rem]"
          >
            {title}
          </h2>
          {intro && <p className="mt-4 text-base leading-relaxed text-white/60 sm:text-lg">{intro}</p>}
        </Reveal>
        {children}
      </div>
    </section>
  )
}

function Spot({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <SpotlightCard
      theme="dark"
      spotlightColor="rgba(125, 211, 214, 0.18)"
      className={cn('landing-card rounded-2xl! p-6!', className)}
    >
      {children}
    </SpotlightCard>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-white/15 bg-white/5 px-2 text-[11px] leading-5 text-white/65">
      {children}
    </span>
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
          <span className="text-[13px] font-medium text-white/80">{r.name}</span>
          <div className="grid grid-cols-2 gap-1.5 text-[12px] leading-snug">
            <span className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-white/50">
              {l('pilot.before')}
            </span>
            <span
              className={cn(
                'rounded-lg border px-3 py-2.5',
                r.pilot
                  ? 'border-brand-300/40 bg-brand-500/20 font-medium text-brand-100 shadow-[0_0_30px_-8px_rgba(76,154,158,0.6)]'
                  : 'border-white/10 bg-white/[0.03] text-white/50',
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
