// Minimal Gemini REST client. Server-side only: the API key never reaches the browser.
import { createHash } from 'node:crypto'
import { LruCache } from '../lru'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
// Gemini free tier replies in 1-6 s, sometimes more. Each try gets 8 s; a slow or busy try is retried once.
const TIMEOUT_MS = 8_000

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim())
}

// Answers already given by this server instance, keyed by a hash of model + output mode +
// prompt. Every prompt is built from one step's template and that step's inputs, so the key is
// effectively "step + input". Holds the promise, so two identical requests at the same time
// share one model call. Failed calls are not kept.
const answers = new LruCache<Promise<string>>(100, 10 * 60_000)

export function promptKey(model: string, json: boolean, prompt: string): string {
  return createHash('sha256')
    .update(`${model}\n${json ? 'json' : 'text'}\n${prompt}`)
    .digest('base64url')
}

export async function callGemini(prompt: string, opts: { json?: boolean } = {}): Promise<string> {
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL
  const key = promptKey(model, Boolean(opts.json), prompt)
  const cached = answers.get(key)
  if (cached) return cached
  const pending = callWithRetry(prompt, opts)
  answers.set(key, pending)
  pending.catch(() => answers.delete(key))
  return pending
}

// Gemini sometimes answers 429/503 when busy. Try once more after a short pause, then give up
// so the caller can fall back to rules.
async function callWithRetry(prompt: string, opts: { json?: boolean }): Promise<string> {
  try {
    return await callGeminiOnce(prompt, opts)
  } catch (err) {
    if (!(
      err instanceof Error &&
      (/HTTP (429|500|503)/.test(err.message) || err.name === 'AbortError' || /abort/i.test(err.message))
    ))
      throw err
    await new Promise((r) => setTimeout(r, 800))
    return callGeminiOnce(prompt, opts)
  }
}

async function callGeminiOnce(prompt: string, opts: { json?: boolean }): Promise<string> {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) throw new Error('GEMINI_API_KEY not set')
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL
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
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
    if (!text.trim()) throw new Error('Gemini returned empty text')
    return text.trim()
  } finally {
    clearTimeout(timer)
  }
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
