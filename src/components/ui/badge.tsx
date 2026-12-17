import * as React from 'react'
import { cn } from '@/lib/utils'

// The app's only badge: a small square-cornered monospace tag (used for the AI source).
function Badge({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex w-fit shrink-0 items-center rounded-sm border border-line bg-white px-1.5 font-mono text-[11px] leading-[18px] text-zinc-600',
        className,
      )}
      {...props}
    />
  )
}

export { Badge }
