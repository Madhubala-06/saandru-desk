import * as React from 'react'
import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-24 w-full rounded-md border border-input bg-white px-2.5 py-2 text-base leading-relaxed text-ink sm:text-sm transition-[color,box-shadow] outline-none placeholder:text-zinc-400 focus-visible:border-brand-600 focus-visible:ring-2 focus-visible:ring-brand-600/15 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
