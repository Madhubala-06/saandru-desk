// Minimal Gemini REST client. Server-side only: the API key never reaches the browser.
import { createHash } from 'node:crypto'
import { LruCache } from '../lru'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
// Gemini free tier replies in 1-6 s, sometimes more. Each try gets 8 s; a slow or busy try is retried once.
const TIMEOUT_MS = 8_000

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim())
}

// The four places AI helps, used for model routing and usage tracking.
export type AiFeature = 'doc' | 'field' | 'review' | 'letter'

// Model routing: each feature can use its own model (GEMINI_MODEL_DOC, GEMINI_MODEL_FIELD,
// GEMINI_MODEL_REVIEW, GEMINI_MODEL_LETTER), else GEMINI_MODEL, else the default.
// For example, keep the cheap model for short messages and use a stronger one for the RI review.
export function modelFor(feature?: AiFeature): string {
  const own = feature ? process.env[`GEMINI_MODEL_${feature.toUpperCase()}`]?.trim() : undefined
  return own || process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL
}

// One model answer plus what it cost. Tokens come from Gemini's usageMetadata
// (output includes "thinking" tokens, which are billed as output).
type Answer = { text: string; inputTokens: number; outputTokens: number; attempts: number }
export type GeminiResult = Answer & { model: string; cached: boolean; latencyMs: number }

// Answers already given by this server instance, keyed by a hash of model + output mode +
// prompt. Every prompt is built from one step's template and that step's inputs, so the key is
// effectively "step + input". Holds the promise, so two identical requests at the same time
// share one model call. Failed calls are not kept.
const answers = new LruCache<Promise<Answer>>(100, 10 * 60_000)

export function promptKey(model: string, json: boolean, prompt: string): string {
  return createHash('sha256')
    .update(`${model}\n${json ? 'json' : 'text'}\n${prompt}`)
    .digest('base64url')
}

type CallOptions = { json?: boolean; feature?: AiFeature }

export async function callGemini(prompt: string, opts: CallOptions = {}): Promise<string> {
  return (await callGeminiDetailed(prompt, opts)).text
}

// Like callGemini, but also says which model answered, whether the answer came from the cache
// (no tokens spent), how long it took and how many tokens it used.
export async function callGeminiDetailed(prompt: string, opts: CallOptions = {}): Promise<GeminiResult> {
  const started = Date.now()
  const model = modelFor(opts.feature)
  const key = promptKey(model, Boolean(opts.json), prompt)
  const cached = answers.get(key)
  if (cached) {
    const a = await cached
    return {
      text: a.text,
      inputTokens: 0,
      outputTokens: 0,
      attempts: 0,
      model,
      cached: true,
      latencyMs: Date.now() - started,
    }
  }
  const pending = callWithRetry(prompt, model, opts)
  answers.set(key, pending)
  pending.catch(() => answers.delete(key))
  const a = await pending
  return { ...a, model, cached: false, latencyMs: Date.now() - started }
}

// Gemini sometimes answers 429/503 when busy. Try once more after a short pause, then give up
// so the caller can fall back to rules.
async function callWithRetry(prompt: string, model: string, opts: CallOptions): Promise<Answer> {
  try {
    return { ...(await callGeminiOnce(prompt, model, opts)), attempts: 1 }
  } catch (err) {
    if (!(
      err instanceof Error &&
      (/HTTP (429|500|503)/.test(err.message) || err.name === 'AbortError' || /abort/i.test(err.message))
    ))
      throw err
    await new Promise((r) => setTimeout(r, 800))
    return { ...(await callGeminiOnce(prompt, model, opts)), attempts: 2 }
  }
}

type GeminiBody = {
  candidates?: { content?: { parts?: { text?: string }[] } }[]
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number }
}

async function callGeminiOnce(prompt: string, model: string, opts: CallOptions): Promise<Omit<Answer, 'attempts'>> {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) throw new Error('GEMINI_API_KEY not set')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          thinkingConfig: { thinkingLevel: 'minimal' },
          maxOutputTokens: 1024,
          ...(opts.json ? { responseMimeType: 'application/json' } : {}),
        },
      }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
    const body = (await res.json()) as GeminiBody
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
    if (!text.trim()) throw new Error('Gemini returned empty text')
    const usage = body.usageMetadata ?? {}
    return {
      text: text.trim(),
      inputTokens: usage.promptTokenCount ?? 0,
      outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
    }
  } finally {
    clearTimeout(timer)
  }
}

// Short, non-secret label for why a model call failed (stored with the usage record).
export function errorKind(err: unknown): string {
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err)
  const http = msg.match(/HTTP (\d{3})/)
  if (http) return `http-${http[1]}`
  if (/abort/i.test(msg)) return 'timeout'
  if (/JSON|Unexpected token/i.test(msg)) return 'bad-json'
  if (/empty text/.test(msg)) return 'empty'
  return 'error'
}

// Remove anything that looks like an Aadhaar number (12 digits) or phone number (10 digits)
// before text is sent to the model.
export function redactPII(text: string): string {
  return text
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[எண் மறைக்கப்பட்டது]')
    .replace(/\b[6-9]\d{9}\b/g, '[எண் மறைக்கப்பட்டது]')
}

export function parseJson<T>(text: string): T {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
  return JSON.parse(cleaned) as T
}
