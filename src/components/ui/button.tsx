import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Slot } from 'radix-ui'

// Flat buttons, 6px radius, no shadows. On phones every button is at least 44px tall;
// from `sm` up they shrink to a desktop-tool height. The accent colour is only used for the
// primary action; approve uses it too (it is the primary action at that step), reject is red.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-brand-700 text-white hover:bg-brand-800',
        approve: 'bg-brand-700 text-white hover:bg-brand-800',
        destructive: 'bg-red-700 text-white hover:bg-red-800',
        warn: 'border border-zinc-300 bg-white text-ink hover:bg-zinc-50',
        outline: 'border border-zinc-300 bg-white text-ink hover:bg-zinc-50',
        secondary: 'border border-zinc-300 bg-white text-ink hover:bg-zinc-50',
        ghost: 'text-ink hover:bg-zinc-100',
        link: 'text-brand-700 underline-offset-4 hover:underline',
      },
      size: {
        default: 'min-h-11 px-3.5 py-2 sm:min-h-9',
        sm: 'min-h-10 px-2.5 py-1 text-[13px] sm:min-h-8',
        lg: 'min-h-11 px-5 py-2.5 sm:min-h-10',
        icon: 'size-11 sm:size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
