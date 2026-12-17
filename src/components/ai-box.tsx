'use client'

import { useState, useTransition } from 'react'
import { AlertCircle, Bot, Sparkles, Wand2 } from 'lucide-react'
import type { AiResponse } from '@/app/actions/ai'
import type { AiResult } from '@/lib/ai/assist'
import { buttonStyles } from './ui'

// Shows an AI suggestion that the officer can copy into the form and edit.
// The suggestion never submits anything by itself.
export function AiBox<T>({
  buttonLabel,
  buttonEn,
  request,
  onUse,
  useLabel = 'இதைப் பயன்படுத்து',
  disabled,
  disabledHint,
}: {
  buttonLabel: string
  buttonEn: string
  request: () => Promise<AiResponse>
  onUse: (result: AiResult<T>) => void
  useLabel?: string
  disabled?: boolean
  disabledHint?: string
}) {
  const [result, setResult] = useState<AiResult<T> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function ask() {
    setError(null)
    startTransition(async () => {
      try {
        const res = await request()
        if (res.ok) setResult(res.result as AiResult<T>)
        else setError(res.error)
      } catch {
        setError('AI உதவி கிடைக்கவில்லை. மீண்டும் முயலவும் (could not get a suggestion)')
      }
    })
  }

  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2">
          <Sparkles size={20} className="mt-0.5 shrink-0 text-brand-700" aria-hidden />
          <div>
            <p className="font-semibold" lang="ta">
              AI பரிந்துரை
            </p>
            <p className="text-xs text-muted">Suggestion only. You review, edit and decide.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={ask}
          disabled={pending || disabled}
          className={`${buttonStyles.secondary} sm:shrink-0`}
        >
          <Wand2 size={18} aria-hidden />
          <span>
            {pending ? 'உருவாக்குகிறது…' : buttonLabel}
            <span className="sr-only"> ({buttonEn})</span>
          </span>
        </button>
      </div>
      {disabled && disabledHint && <p className="mt-2 text-xs text-muted">{disabledHint}</p>}

      <div aria-live="polite">
        {pending && (
          <div className="mt-3 space-y-2" aria-busy="true">
            <div className="h-3 w-3/4 animate-pulse rounded bg-brand-100" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-brand-100" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-brand-100" />
          </div>
        )}
        {error && !pending && (
          <p className="mt-3 flex items-center gap-2 text-sm text-red-700" role="alert">
            <AlertCircle size={16} aria-hidden /> {error}
          </p>
        )}
        {result && !pending && (
          <div className="mt-3 rounded-lg border border-line bg-white p-3">
            <SourceChip source={result.source} fallbackReason={result.fallbackReason} />
            <p className="mt-2 text-sm whitespace-pre-wrap" lang="ta">
              {result.text}
            </p>
            <button type="button" className={`${buttonStyles.ghost} mt-2 -ml-2`} onClick={() => onUse(result)}>
              {useLabel} <span className="text-xs font-normal text-muted">· use (you can still edit)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export function SourceChip({ source, fallbackReason }: { source: string; fallbackReason?: string }) {
  if (source === 'gemini')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-800">
        <Sparkles size={12} aria-hidden /> Gemini AI
      </span>
    )
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
      <Bot size={12} aria-hidden /> விதி அடிப்படை · Rule-based
      {fallbackReason === 'ai-error' ? ' (AI unavailable)' : fallbackReason === 'no-key' ? ' (AI off)' : ''}
    </span>
  )
}
