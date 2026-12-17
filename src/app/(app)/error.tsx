'use client'

import { useT } from '@/components/lang-provider'
import { Button } from '@/components/ui/button'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t } = useT()
  return (
    <div className="flex max-w-md flex-col items-start gap-2 py-10" role="alert">
      <h1 className="text-xl font-semibold">{t('err.title')}</h1>
      <p className="text-sm text-muted">{t('err.body')}</p>
      <Button type="button" onClick={reset} className="mt-2">
        {t('err.retry')}
      </Button>
    </div>
  )
}
