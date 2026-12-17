import { Suspense, type ReactNode } from 'react'
import Link from 'next/link'
import { LogOut } from 'lucide-react'
import { logoutAction } from '@/app/actions/auth'
import { requireUser, withUserRole } from '@/lib/auth'
import { personName } from '@/lib/data-en'
import { translator, type Lang } from '@/lib/i18n'
import { ROLE_LABELS } from '@/lib/labels'
import { getLang } from '@/lib/lang'
import { getQueueCount } from '@/lib/queries'
import { LazyCommandPalette, SearchButton } from './command-palette-trigger'
import { LangProvider, PendingContent } from './lang-provider'
import { LanguageToggle } from './language-toggle'
import { MobileTabs, SidebarNav, type NavItem } from './nav-links'
import { ToastHost } from './toast-host'
import { Skeleton } from './ui/skeleton'
import { TooltipProvider } from './ui/tooltip'

// Desktop: slim left sidebar. Phones: compact top bar and a bottom tab bar.
//
// The frame only needs the language cookie, so it renders at once and the page starts loading
// in parallel. The parts that need the user (navigation with the queue count, name and role)
// stream in their own Suspense boundaries.
export async function AppShell({ children }: { children: ReactNode }) {
  const lang = await getLang()
  const { t } = translator(lang)

  return (
    <LangProvider lang={lang}>
      <TooltipProvider delayDuration={300}>
        <div lang={lang} className="min-h-screen lg:pl-68">
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm"
          >
            {t('shell.skip')}
          </a>

          <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 flex-col border-r border-line bg-surface lg:flex">
            <div className="flex h-14 items-center px-5">
              <Wordmark />
            </div>
            <div className="px-3">
              <SearchButton label={t('nav.search')} />
            </div>
            <Suspense fallback={<NavSkeleton />}>
              <ShellNav lang={lang} variant="sidebar" />
            </Suspense>
            <div className="mt-auto flex flex-col gap-3 border-t border-line px-5 py-4">
              <Suspense fallback={<UserSkeleton />}>
                <ShellUser lang={lang} />
              </Suspense>
              <LanguageToggle label={t('shell.language')} />
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="-ml-2 flex min-h-8 items-center gap-2 rounded-md px-2 text-sm text-muted hover:bg-zinc-100 hover:text-ink"
                >
                  <LogOut size={15} aria-hidden />
                  {t('shell.logout')}
                </button>
              </form>
            </div>
          </aside>

          <header className="sticky top-0 z-30 flex h-13 items-center gap-2 border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
            <Wordmark />
            <LanguageToggle label={t('shell.language')} className="ml-auto shrink-0" />
            <form action={logoutAction} className="shrink-0">
              <button
                type="submit"
                aria-label={t('shell.logout')}
                title={t('shell.logout')}
                className="-mr-2 flex size-11 items-center justify-center rounded-md text-muted hover:bg-zinc-100 hover:text-ink"
              >
                <LogOut size={18} aria-hidden />
              </button>
            </form>
          </header>

          <main id="main" className="px-4 pt-5 pb-24 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
            <PendingContent className="max-w-[1160px]">{children}</PendingContent>
          </main>

          <Suspense fallback={null}>
            <ShellNav lang={lang} variant="mobile" />
          </Suspense>
          <ToastHost />
        </div>
      </TooltipProvider>
    </LangProvider>
  )
}

// The queue count runs at the same time as the user lookup (see withUserRole).
async function ShellNav({ lang, variant }: { lang: Lang; variant: 'sidebar' | 'mobile' }) {
  const [user, count] = await withUserRole(getQueueCount)
  const { t } = translator(lang)
  const items: NavItem[] = [{ href: '/', label: t('nav.queue'), short: t('nav.queue'), icon: 'queue', count }]
  if (user.role === 'TAHSILDAR')
    items.push({ href: '/applications', label: t('nav.all'), short: t('nav.allShort'), icon: 'all' })
  if (variant === 'mobile')
    return (
      <>
        <MobileTabs items={items} label={t('shell.nav')} searchLabel={t('nav.search')} />
        <LazyCommandPalette showAll={user.role === 'TAHSILDAR'} />
      </>
    )
  return <SidebarNav items={items} label={t('shell.nav')} className="mt-4 px-3" />
}

async function ShellUser({ lang }: { lang: Lang }) {
  const user = await requireUser()
  const name = personName(user.name, user.nameEn, lang)
  return (
    <div className="min-w-0 leading-snug">
      <div className="truncate text-sm font-medium" lang={name.primaryLang}>
        {name.primary}
      </div>
      <div className="truncate text-xs text-muted">{ROLE_LABELS[user.role][lang]}</div>
    </div>
  )
}

function NavSkeleton() {
  return (
    <div className="mt-4 flex flex-col gap-2 px-5" aria-hidden>
      <Skeleton className="h-4 w-32" />
    </div>
  )
}

function UserSkeleton() {
  return (
    <div className="flex flex-col gap-1.5" aria-hidden>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-3 w-20" />
    </div>
  )
}

function Wordmark() {
  return (
    <Link href="/" className="flex shrink-0 items-baseline gap-1.5 rounded-sm" aria-label="சான்று மேசை · Saandru Desk">
      <span className="font-heading text-[17px] font-semibold tracking-tight" lang="ta">
        சான்று
      </span>
      <span className="font-mono text-[10px] text-muted">REV-103</span>
    </Link>
  )
}

export function ShellSkeleton() {
  return (
    <div className="min-h-screen lg:pl-68" aria-busy="true">
      <div className="fixed inset-y-0 left-0 hidden w-68 border-r border-line bg-surface lg:block" />
      <div className="h-13 border-b border-line lg:hidden" />
    </div>
  )
}
