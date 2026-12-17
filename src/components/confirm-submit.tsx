'use client'

import { useState, type ComponentProps, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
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

// A button that opens a confirm dialog. Only the dialog's confirm button submits the form,
// using the `form` attribute because the dialog is rendered in a portal outside the <form>.
// `resetKey` is the latest server action result: when a new result arrives (for example an
// error), the dialog closes so the officer sees the message on the page.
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
  children,
}: {
  formId: string
  action: string
  resetKey: unknown
  disabled?: boolean
  variant: Variant
  icon: ReactNode
  label: ReactNode
  title: ReactNode
  description: ReactNode
  confirmLabel: ReactNode
  children?: ReactNode
}) {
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
      <AlertDialogContent className="gap-5 sm:max-w-xl">
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle className="text-lg leading-snug">{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="text-sm text-muted">{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {children && <div className="flex min-w-0 flex-col gap-4 text-sm">{children}</div>}
        <AlertDialogFooter className="gap-2 sm:flex-wrap sm:gap-2">
          <AlertDialogCancel variant="secondary" className="w-full sm:w-auto">
            <span className="flex flex-col items-center leading-tight">
              <span lang="ta">திரும்பிச் செல்</span>
              <span className="text-xs font-normal opacity-80">Go back</span>
            </span>
          </AlertDialogCancel>
          <ConfirmButton formId={formId} action={action} variant={variant} icon={icon}>
            {confirmLabel}
          </ConfirmButton>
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
  icon: ReactNode
  children: ReactNode
}) {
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
      {pending ? 'சேமிக்கிறது… · Saving' : children}
    </Button>
  )
}
