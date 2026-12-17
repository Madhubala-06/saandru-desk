import Link from 'next/link'
import { FileCheck2, LogOut } from 'lucide-react'
import { logoutAction } from '@/app/actions/auth'
import { requireUser } from '@/lib/auth'
import { ROLE_LABELS } from '@/lib/labels'
import { NavLinks } from './nav-links'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

export async function AppHeader() {
  const user = await requireUser()
  const role = ROLE_LABELS[user.role]
  const links = [{ href: '/', ta: 'என் பணிகள்', en: 'My queue' }]
  if (user.role === 'TAHSILDAR') links.push({ href: '/applications', ta: 'அனைத்தும்', en: 'All applications' })
  return (
    <header className="sticky top-0 z-30 border-b border-brand-900 bg-brand-800 text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 sm:flex-nowrap sm:px-6">
        <Link href="/" className="flex items-center gap-2 rounded-md py-1 pr-2">
          <FileCheck2 size={24} className="shrink-0" aria-hidden />
          <span className="flex flex-col leading-tight">
            <span className="font-bold whitespace-nowrap" lang="ta">
              சான்று மேசை
            </span>
            <span className="hidden text-[11px] text-brand-100 sm:block">Saandru Desk · REV-103</span>
          </span>
        </Link>
        <NavLinks links={links} className="order-last w-full sm:order-none sm:w-auto" />
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden text-right leading-tight sm:block">
            <div className="text-sm font-semibold" lang="ta">
              {user.name}
            </div>
            <div className="text-[11px] text-brand-100">
              <span lang="ta">{role.ta}</span> · {role.en}
            </div>
          </div>
          <form action={logoutAction}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="submit"
                  className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-3 text-sm hover:bg-white/10"
                  aria-label="வெளியேறு (log out)"
                >
                  <LogOut size={18} aria-hidden />
                  <span className="hidden md:inline">வெளியேறு</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>வெளியேறு · Log out</TooltipContent>
            </Tooltip>
          </form>
        </div>
      </div>
    </header>
  )
}

export function HeaderSkeleton() {
  return (
    <header className="h-[60px] border-b border-brand-900 bg-brand-800" aria-busy="true">
      <span className="sr-only">ஏற்றுகிறது (loading)</span>
    </header>
  )
}
