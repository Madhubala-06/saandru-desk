import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, CircleAlert, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { buttonVariants } from './ui/button'

export { Skeleton } from './ui/skeleton'

// Class names for links and native buttons that should look like buttons.
// Backed by the shadcn/ui button variants so <Button> and these stay in sync.
export const buttonStyles = {
  primary: buttonVariants(),
  danger: buttonVariants({ variant: 'destructive' }),
  secondary: buttonVariants({ variant: 'secondary' }),
  ghost: buttonVariants({ variant: 'ghost', size: 'sm' }),
  small: buttonVariants({ variant: 'secondary', size: 'sm' }),
}

// A labelled form field. One language only; the hint sits under the control.
export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  )
}

// Section inside the application "file": a heading and a hairline divider, no box.
export function Section({
  title,
  meta,
  children,
  className,
  id,
}: {
  title: string
  meta?: ReactNode
  children: ReactNode
  className?: string
  id?: string
}) {
  return (
    <section aria-labelledby={id} className={cn('border-t border-line pt-5', className)}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-[15px] font-semibold">
          {title}
        </h2>
        {meta && <div className="text-[13px] text-muted">{meta}</div>}
      </div>
      {children}
    </section>
  )
}

const NOTE_ICON = { red: CircleAlert, amber: AlertTriangle, green: CheckCircle2, neutral: Info }

// Short inline message. Only warnings get a light tint; good news and info stay plain text.
export function Note({
  tone,
  children,
  className,
}: {
  tone: 'red' | 'amber' | 'green' | 'neutral'
  children: ReactNode
  className?: string
}) {
  const Icon = NOTE_ICON[tone]
  return (
    <div
      role={tone === 'red' ? 'alert' : 'status'}
      className={cn(
        'flex gap-2 text-sm',
        tone === 'red' && 'rounded-md bg-red-50 px-3 py-2 text-red-900',
        tone === 'amber' && 'rounded-md bg-amber-50 px-3 py-2 text-amber-950',
        (tone === 'green' || tone === 'neutral') && 'text-zinc-700',
        className,
      )}
    >
      <Icon
        size={15}
        className={cn(
          'mt-[3px] shrink-0',
          tone === 'red' && 'text-red-700',
          tone === 'amber' && 'text-amber-700',
          tone === 'green' && 'text-green-700',
          tone === 'neutral' && 'text-muted',
        )}
        aria-hidden
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
