'use client'

import { useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { subscribeToasts, takePendingToasts, toastVersion } from './toast-host'
import { Toaster } from './ui/sonner'

// Loaded on demand by ToastHost. Child effects run first, so the Toaster is listening before
// the queued toasts are shown.
export function ToastView() {
  const v = useSyncExternalStore(subscribeToasts, toastVersion, () => 0)
  useEffect(() => {
    for (const p of takePendingToasts())
      toast.success(p.title, {
        id: `done-${p.refNo}`,
        duration: 10000,
        description: (
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="font-mono text-xs">{p.refNo}</span>
            {p.id && (
              <Link href={`/applications/${p.id}`} className="font-medium text-brand-700 underline underline-offset-2">
                {p.linkLabel}
              </Link>
            )}
          </span>
        ),
      })
  }, [v])
  return <Toaster position="top-right" offset={16} mobileOffset={{ top: 60 }} />
}
