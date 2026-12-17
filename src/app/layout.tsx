import type { Metadata, Viewport } from 'next'
import { Anek_Tamil, Inter, Noto_Sans_Tamil } from 'next/font/google'
import './globals.css'

// Inter for Latin text and numbers, Noto Sans Tamil for Tamil body text, Anek Tamil for Tamil headings.
// All three are variable fonts (one file covers every weight), split by script with
// unicode-range, and shown with font-display: swap. Only the body fonts are preloaded; the
// heading font loads when a Tamil heading first needs it.
const inter = Inter({ variable: '--font-inter', subsets: ['latin'] })
const tamil = Noto_Sans_Tamil({ variable: '--font-tamil', subsets: ['tamil'] })
const anek = Anek_Tamil({ variable: '--font-anek', subsets: ['tamil'], preload: false })

export const metadata: Metadata = {
  title: 'சான்று மேசை · Saandru Desk',
  description: 'வருமானச் சான்றிதழ் பணிப்பாய்வு - Income certificate workflow for taluk offices',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
}

// `lang` starts as Tamil (the default language). The app shell sets the chosen language on its
// own wrapper and on <html> once the language cookie is read (see components/lang-provider.tsx).
export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ta" className={`${inter.variable} ${tamil.variable} ${anek.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  )
}
