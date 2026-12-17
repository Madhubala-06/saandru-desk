'use client'

import Link from 'next/link'
import { useT } from '@/components/lang-provider'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  const { t } = useT()
  return (
    <div className="flex max-w-md flex-col items-start gap-2 py-10">
      <h1 className="text-xl font-semibold">{t('nf.title')}</h1>
      <p className="text-sm text-muted">{t('nf.body')}</p>
      <Button asChild variant="secondary" className="mt-2">
        <Link href="/">{t('nav.queue')}</Link>
      </Button>
    </div>
  )
}
