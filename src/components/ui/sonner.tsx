'use client'

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

// Light theme only. Flat toast: hairline border, small radius, the only shadow is the popover one.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-green-700" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4 text-amber-700" />,
        error: <OctagonXIcon className="size-4 text-red-700" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast: '!items-start !gap-2.5 !px-3.5 !py-3 !shadow-lg !shadow-zinc-950/5 font-sans',
          title: '!text-sm !font-medium',
          description: '!text-[13px] !text-muted',
          icon: '!mt-0.5',
        },
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': '6px',
          '--width': '360px',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
