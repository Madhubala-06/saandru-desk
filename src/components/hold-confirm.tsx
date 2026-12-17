'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { useT } from './lang-provider'
import { HoldButton, type HoldTone } from './react-bits/hold-button'
import { Button } from './ui/button'

// Final Approve / Reject inside the confirm dialog: press and hold for one second (mouse, touch,
// or Enter / Space on a keyboard). People who cannot hold (for example some screen reader and
// switch users) can choose "confirm with one press", which shows an ordinary confirm button:
// still two deliberate steps, like the hold.
export function HoldConfirm({
  formId,
  action,
  tone,
  children,
}: {
  formId: string
  action: string
  tone: HoldTone
  children: ReactNode
}) {
  const { t } = useT()
  // The dialog is a React child of the form, so useFormStatus still sees the submission.
  const { pending } = useFormStatus()
  const submitter = useRef<HTMLButtonElement>(null)
  const [plain, setPlain] = useState(false)
  const plainButton = useRef<HTMLButtonElement>(null)

  // The link that switched modes disappears, so keep keyboard focus on the new button.
  useEffect(() => {
    if (plain) plainButton.current?.focus()
  }, [plain])

  function submit() {
    const form = document.getElementById(formId) as HTMLFormElement | null
    form?.requestSubmit(submitter.current ?? undefined)
  }

  // Rendered inside the dialog footer: the hint is a full-width row above the buttons on wide
  // screens and sits just above the button on phones (the footer is a reversed column there).
  return (
    <>
      <div className="flex flex-col text-xs leading-snug text-muted sm:order-first sm:basis-full sm:flex-row sm:items-center sm:justify-between sm:pb-1">
        {plain ? null : <span>{t('hold.hint')}</span>}
        {!plain && (
          <button
            type="button"
            onClick={() => setPlain(true)}
            className="-my-1 self-start py-1 underline decoration-zinc-300 underline-offset-2 hover:text-ink sm:self-auto"
          >
            {t('hold.fallback')}
          </button>
        )}
      </div>
      <button ref={submitter} type="submit" form={formId} name="action" value={action} hidden tabIndex={-1} />
      {plain ? (
        <Button
          ref={plainButton}
          type="submit"
          form={formId}
          name="action"
          value={action}
          variant={tone === 'red' ? 'destructive' : 'approve'}
          disabled={pending}
          className="w-full sm:w-auto"
        >
          {pending ? t('panel.saving') : children}
        </Button>
      ) : (
        <HoldButton
          tone={tone}
          hint={t('hold.sr')}
          doneLabel={t('panel.saving')}
          disabled={pending}
          onHold={submit}
          className="w-full sm:w-auto"
        >
          {children}
        </HoldButton>
      )}
    </>
  )
}
