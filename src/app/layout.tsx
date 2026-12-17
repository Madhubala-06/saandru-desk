import type { Metadata, Viewport } from 'next'
import { Noto_Sans, Noto_Sans_Tamil } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import './globals.css'

const tamil = Noto_Sans_Tamil({ variable: '--font-tamil', subsets: ['tamil'], weight: ['400', '500', '600', '700'] })
const latin = Noto_Sans({ variable: '--font-latin', subsets: ['latin'], weight: ['400', '500', '600', '700'] })

export const metadata: Metadata = {
  title: 'சான்று மேசை · Saandru Desk',
  description: 'வருமானச் சான்றிதழ் பணிப்பாய்வு - Income certificate workflow for taluk offices',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#19545e',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ta" className={`${tamil.variable} ${latin.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <TooltipProvider delayDuration={200}>
          {children}
          <Toaster position="top-center" offset={76} mobileOffset={{ top: 112 }} closeButton />
        </TooltipProvider>
      </body>
    </html>
  )
}
