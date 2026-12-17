import { Suspense } from 'react'
import { AppHeader, HeaderSkeleton } from '@/components/app-header'

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        முதன்மை உள்ளடக்கத்திற்குச் செல்லவும் (skip to content)
      </a>
      <Suspense fallback={<HeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  )
}
