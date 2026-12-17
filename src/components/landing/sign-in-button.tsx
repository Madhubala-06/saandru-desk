'use client'

import { useFormStatus } from 'react-dom'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { buttonVariants } from '../ui/button'

// Submit button for the landing page's demo sign-in forms: shows "Signing in…" while the server
// action runs. The form itself is server-rendered and works without JavaScript.
export function SignInButton({
  label,
  pendingLabel,
  ariaLabel,
  primary = false,
}: {
  label: string
  pendingLabel: string
  ariaLabel: string
  primary?: boolean
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={ariaLabel}
      className={cn(buttonVariants({ variant: primary ? 'default' : 'outline' }), 'group w-full sm:w-auto sm:min-w-32')}
    >
      <span aria-live="polite">{pending ? pendingLabel : label}</span>
      <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
    </button>
  )
}
