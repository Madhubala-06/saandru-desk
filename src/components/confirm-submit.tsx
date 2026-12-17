'use client'

import { useState, type ComponentProps, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { useFormStatus } from 'react-dom'
import { cn } from '@/lib/utils'
import { useT } from './lang-provider'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog'
import { Button } from './ui/button'

type Variant = ComponentProps<typeof Button>['variant']

// Loaded when a final decision dialog opens, not with the page.
const HoldConfirm = dynamic(() => import('./hold-confirm').then((m) => m.HoldConfirm), {
  loading: () => <div className="h-11 w-full rounded-md border border-line sm:h-9 sm:w-40" aria-hidden />,
})

// A button that opens a confirm dialog. Only the dialog's confirm button submits the form,
// using the `form` attribute because the dialog is rendered in a portal outside the <form>.
// `resetKey` is the latest server action result: when a new result arrives (for example an
// error), the dialog closes so the officer sees the message on the page. With `hold`, the
// confirm button is press-and-hold (final, irreversible decisions).
export function ConfirmSubmit({
  formId,
  action,
  resetKey,
  disabled,
  variant,
  icon,
  label,
  title,
  description,
  confirmLabel,
  hold,
  children,
}: {
  formId: string
  action: string
  resetKey: unknown
  disabled?: boolean
  variant: Variant
  icon?: ReactNode
  label: ReactNode
  title: ReactNode
  description: ReactNode
  confirmLabel: ReactNode
  hold?: 'brand' | 'red'
  children?: ReactNode
}) {
  const { t } = useT()
  const [openedWith, setOpenedWith] = useState<{ key: unknown } | null>(null)
  const open = openedWith !== null && openedWith.key === resetKey
  return (
    <AlertDialog open={open} onOpenChange={(o) => setOpenedWith(o ? { key: resetKey } : null)}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} disabled={disabled} className="w-full sm:w-auto">
          {icon}
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="gap-4 sm:max-w-lg">
        <AlertDialogHeader className="place-items-start gap-1 text-left">
          <AlertDialogTitle className="text-base leading-snug">{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="text-sm text-muted">{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {children && <div className="flex min-w-0 flex-col gap-3 text-sm">{children}</div>}
        <AlertDialogFooter
          className={cn('gap-2 border-t border-line pt-4 sm:items-center sm:gap-2', hold && 'sm:flex-wrap')}
        >
          <AlertDialogCancel variant="secondary" className="w-full sm:w-auto">
            {t('panel.goBack')}
          </AlertDialogCancel>
          {hold ? (
            <HoldConfirm formId={formId} action={action} tone={hold}>
              {confirmLabel}
            </HoldConfirm>
          ) : (
            <ConfirmButton formId={formId} action={action} variant={variant} icon={icon}>
              {confirmLabel}
            </ConfirmButton>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ConfirmButton({
  formId,
  action,
  variant,
  icon,
  children,
}: {
  formId: string
  action: string
  variant: Variant
  icon?: ReactNode
  children: ReactNode
}) {
  const { t } = useT()
  // The dialog is a React child of the form, so useFormStatus still sees the submission.
  const { pending } = useFormStatus()
  return (
    <Button
      type="submit"
      form={formId}
      name="action"
      value={action}
      variant={variant}
      disabled={pending}
      className="w-full sm:w-auto"
    >
      {icon}
      {pending ? t('panel.saving') : children}
    </Button>
  )
}
