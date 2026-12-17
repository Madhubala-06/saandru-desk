'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

// After a workflow action the server redirects to /?done=ACTION&ref=...&id=...
// This shows a toast once, then removes the query so a refresh does not show it again.
// Without JavaScript the page renders a plain banner instead (see the <noscript> next to it).
export function DoneToast({ ta, en, refNo, id }: { ta: string; en: string; refNo: string; id?: string }) {
  const router = useRouter()
  useEffect(() => {
    toast.success(
      <span>
        <span lang="ta">{ta}</span> · {en}
      </span>,
      {
        id: `done-${refNo}`,
        duration: 10000,
        description: (
          <span className="flex flex-col gap-1">
            <span className="font-mono text-xs">{refNo}</span>
            {id && (
              <Link href={`/applications/${id}`} className="font-semibold text-brand-700 underline">
                வரலாற்றைப் பார்க்க (view history)
              </Link>
            )}
          </span>
        ),
      },
    )
    router.replace('/', { scroll: false })
  }, [ta, en, refNo, id, router])
  return null
}
