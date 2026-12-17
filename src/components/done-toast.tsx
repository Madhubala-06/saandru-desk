'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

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
    toast.success(title, {
      id: `done-${refNo}`,
      duration: 10000,
      description: (
        <span className="flex flex-wrap items-center gap-x-2">
          <span className="font-mono text-xs">{refNo}</span>
          {id && (
            <Link href={`/applications/${id}`} className="font-medium text-brand-700 underline underline-offset-2">
              {linkLabel}
            </Link>
          )}
        </span>
      ),
    })
    router.replace('/', { scroll: false })
  }, [title, refNo, id, linkLabel, router])
  return null
}
