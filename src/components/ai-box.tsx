'use client'

import { useState, useTransition } from 'react'
import { CircleAlert, CornerDownLeft } from 'lucide-react'
import type { AiResponse } from '@/app/actions/ai'
import type { AiResult } from '@/lib/ai/assist'
import { useT } from './lang-provider'
import { formatElapsed, LatticeLoader } from './react-bits/lattice-loader'
import ShinyText from './react-bits/shiny-text'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

// AI help styled like a code-review suggestion: a quiet block with a thin left rule, the source
// tag, the text, and three small actions. "Use" copies it into the field, "Edit" copies it and
// puts the cursor in the field, "Dismiss" hides it. A suggestion never submits anything.
export function AiBox<T>({
  buttonLabel,
  request,
  onUse,
  fieldId,
  disabled,
  disabledHint,
}: {
  buttonLabel: string
  request: () => Promise<AiResponse>
  onUse: (result: AiResult<T>) => void
  fieldId: string
  disabled?: boolean
  disabledHint?: string
}) {
  const { t, lang } = useT()
  const [elapsed, setElapsed] = useState<number | null>(null)
  const [result, setResult] = useState<AiResult<T> | null>(null)
  const [applied, setApplied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function ask() {
    setError(null)
    setApplied(false)
    const started = performance.now()
    startTransition(async () => {
      try {
        const res = await request()
        setElapsed(performance.now() - started)
        if (res.ok) setResult(res.result as AiResult<T>)
        else setError(res.error)
      } catch {
        setError(t('ai.error'))
      }
    })
  }

  function use(focus: boolean) {
    if (!result) return
    onUse(result)
    setResult(null)
    setApplied(true)
    if (focus) {
      // Wait for React to put the text into the field, then focus it with the cursor at the end.
      requestAnimationFrame(() => {
        const el = document.getElementById(fieldId) as HTMLTextAreaElement | HTMLInputElement | null
        if (!el) return
        el.focus()
        const end = el.value.length
        el.setSelectionRange?.(end, end)
      })
    }
  }

  const fallback =
    result?.fallbackReason === 'no-key'
      ? t('ai.off')
      : result?.fallbackReason === 'ai-error'
        ? t('ai.unavailable')
        : result?.fallbackReason === 'rate-limit'
          ? t('ai.rateLimited')
          : null

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button type="button" variant="secondary" size="sm" onClick={ask} disabled={pending || disabled}>
          {pending ? t('ai.generating') : buttonLabel}
        </Button>
        <span className="text-xs text-muted">
          {disabled && disabledHint ? disabledHint : t('ai.disclaimer')}
          {lang === 'en' && !(disabled && disabledHint) && <> {t('ai.tamilNote')}</>}
        </span>
      </div>

      <div aria-live="polite">
        {pending && (
          <div className="border-l-2 border-zinc-300 bg-surface px-3 py-2.5" aria-busy="true">
            <LatticeLoader
              label={<ShinyText text={t('ai.working')} color="#52525b" shineColor="#2a9ca1" speed={1.6} />}
            />
          </div>
        )}
        {error && !pending && (
          <p className="flex items-center gap-2 text-sm text-red-700" role="alert">
            <CircleAlert size={15} aria-hidden /> {error}
          </p>
        )}
        {applied && !pending && !result && (
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <CornerDownLeft size={13} aria-hidden /> {t('ai.applied')}
          </p>
        )}
        {result && !pending && (
          <div className="border-l-2 border-zinc-300 bg-surface" data-testid="ai-suggestion">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-3 pt-2.5 text-xs">
              <span className="font-medium text-ink">{t('ai.suggestion')}</span>
              <Badge>{result.source === 'gemini' ? 'gemini' : 'rules'}</Badge>
              {result.source === 'gemini' && elapsed !== null && (
                <span className="font-mono text-zinc-500 tabular-nums">{formatElapsed(elapsed)}</span>
              )}
              {fallback && <span className="text-muted">{fallback}</span>}
              {lang === 'en' && <span className="text-muted">· {t('data.inTamil')}</span>}
            </div>
            <p className="px-3 pt-1.5 pb-2.5 text-sm whitespace-pre-wrap text-zinc-800" lang="ta">
              {result.text}
            </p>
            <div className="flex gap-1 border-t border-line px-2 py-1.5">
              <Button type="button" size="sm" variant="ghost" onClick={() => use(false)} className="font-medium">
                {t('ai.use')}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => use(true)}>
                {t('ai.edit')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setResult(null)}
                className="ml-auto text-muted"
              >
                {t('ai.dismiss')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
