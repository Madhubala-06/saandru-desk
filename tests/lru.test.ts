import { afterEach, describe, expect, it, vi } from 'vitest'
import { callGemini, promptKey } from '@/lib/ai/gemini'
import { LruCache } from '@/lib/lru'

describe('LruCache', () => {
  it('evicts the least recently used entry when full', () => {
    const c = new LruCache<number>(2, 1000)
    c.set('a', 1)
    c.set('b', 2)
    expect(c.get('a')).toBe(1) // "a" is now the most recently used
    c.set('c', 3)
    expect(c.get('b')).toBeUndefined()
    expect(c.get('a')).toBe(1)
    expect(c.get('c')).toBe(3)
    expect(c.size).toBe(2)
  })

  it('forgets entries after the time limit', () => {
    let now = 0
    const c = new LruCache<string>(10, 100, () => now)
    c.set('k', 'v')
    now = 99
    expect(c.get('k')).toBe('v')
    now = 100
    expect(c.get('k')).toBeUndefined()
    expect(c.size).toBe(0)
  })
})

describe('Gemini answer cache', () => {
  const saved = process.env.GEMINI_API_KEY
  afterEach(() => {
    process.env.GEMINI_API_KEY = saved
    vi.unstubAllGlobals()
  })

  const reply = (text: string) =>
    new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 })

  it('calls the model once for the same prompt, and again for a different one', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const fetchSpy = vi.fn(async () => reply('சரி'))
    vi.stubGlobal('fetch', fetchSpy)
    const prompt = `cache test ${Math.random()}`
    expect(await callGemini(prompt)).toBe('சரி')
    expect(await callGemini(prompt)).toBe('சரி')
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    await callGemini(prompt, { json: true })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('does not keep failed calls', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(new Response('bad', { status: 400 }))
      .mockResolvedValueOnce(reply('இரண்டாவது'))
    vi.stubGlobal('fetch', fetchSpy)
    const prompt = `failure test ${Math.random()}`
    await expect(callGemini(prompt)).rejects.toThrow('HTTP 400')
    expect(await callGemini(prompt)).toBe('இரண்டாவது')
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('keys on model, output mode and prompt', () => {
    expect(promptKey('m', false, 'p')).toBe(promptKey('m', false, 'p'))
    expect(promptKey('m', true, 'p')).not.toBe(promptKey('m', false, 'p'))
    expect(promptKey('m2', false, 'p')).not.toBe(promptKey('m', false, 'p'))
  })
})
