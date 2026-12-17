'use client'

import { AlertCircle, RotateCcw } from 'lucide-react'
import { buttonStyles, Card } from '@/components/ui'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Card className="mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center" role="alert">
      <AlertCircle size={28} className="text-red-700" aria-hidden />
      <h1 className="text-xl font-bold" lang="ta">
        ஏதோ தவறு நடந்துவிட்டது
      </h1>
      <p className="text-sm text-muted">Something went wrong. Please try again.</p>
      <button type="button" onClick={reset} className={buttonStyles.primary}>
        <RotateCcw size={18} aria-hidden /> மீண்டும் முயல் · Try again
      </button>
    </Card>
  )
}
