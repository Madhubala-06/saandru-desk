'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { showDoneToast } from './toast-host'

// After a workflow action the server redirects to /?done=ACTION&ref=...&id=...
// This shows a toast once, then removes the query so a refresh does not show it again.
// Without JavaScript the page renders a plain banner instead (see the <noscript> next to it).
export function DoneToast({
  title,
  refNo,
  id,
  linkLabel,
}: {
  title: string
  refNo: string
  id?: string
  linkLabel: string
}) {
  const router = useRouter()
  useEffect(() => {
    showDoneToast({ title, refNo, id, linkLabel })
    router.replace('/', { scroll: false })
  }, [title, refNo, id, linkLabel, router])
  return null
}
