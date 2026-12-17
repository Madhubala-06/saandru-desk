'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useT } from './lang-provider'
import { VoicePill } from './react-bits/voice-pill'

// Minimal types for the Web Speech API (not in TypeScript's DOM library).
type Alternative = { transcript: string }
type Result = { isFinal: boolean; 0: Alternative; length: number }
type ResultEvent = { resultIndex: number; results: { length: number; [i: number]: Result } }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: ResultEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

const noSubscribe = () => () => {}

// Tamil dictation for the VAO's field notes (Web Speech API, lang ta-IN). Recognised sentences
// are appended to the notes; words still being recognised show below in grey. Renders nothing
// where the browser has no speech recognition (for example Firefox).
export function VoiceDictation({ onText }: { onText: (text: string) => void }) {
  const { t } = useT()
  const supported = useSyncExternalStore(
    noSubscribe,
    () => recognitionCtor() !== null,
    () => false,
  )
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)
  const rec = useRef<Recognition | null>(null)
  const onTextRef = useRef(onText)
  useEffect(() => {
    onTextRef.current = onText
  }, [onText])

  useEffect(() => () => rec.current?.abort(), [])

  if (!supported) return null

  function start() {
    const Ctor = recognitionCtor()
    if (!Ctor) return
    const r = new Ctor()
    r.lang = 'ta-IN'
    r.continuous = true
    r.interimResults = true
    r.onresult = (e) => {
      let pending = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        const text = res[0]?.transcript ?? ''
        if (res.isFinal) {
          if (text.trim()) onTextRef.current(text.trim())
        } else pending += text
      }
      setInterim(pending)
    }
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError(t('voice.denied'))
      else if (e.error !== 'no-speech' && e.error !== 'aborted') setError(t('voice.error'))
    }
    r.onend = () => {
      setListening(false)
      setInterim('')
      rec.current = null
    }
    rec.current = r
    setError(null)
    setInterim('')
    try {
      r.start()
      setListening(true)
    } catch {
      setError(t('voice.error'))
    }
  }

  function stop() {
    rec.current?.stop()
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <VoicePill
          listening={listening}
          onToggle={listening ? stop : start}
          label={t('voice.start')}
          stopLabel={t('voice.stop')}
          status={t('voice.listening')}
        />
        {error && (
          <span className="text-xs text-red-700" role="alert">
            {error}
          </span>
        )}
      </div>
      <p aria-live="polite" className="min-h-0 text-[13px] text-muted empty:hidden" lang="ta">
        {interim}
      </p>
    </div>
  )
}
