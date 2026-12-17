// Small least-recently-used cache with a time limit. Used to remember AI answers inside one
// server instance, so the same prompt (same step, same inputs) does not call the model twice.
export class LruCache<V> {
  private map = new Map<string, { value: V; expires: number }>()

  constructor(
    private readonly max: number,
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  get(key: string): V | undefined {
    const hit = this.map.get(key)
    if (!hit) return undefined
    if (hit.expires <= this.now()) {
      this.map.delete(key)
      return undefined
    }
    // Move to the end: the Map keeps insertion order, so the first key is the least recently used.
    this.map.delete(key)
    this.map.set(key, hit)
    return hit.value
  }

  set(key: string, value: V) {
    this.map.delete(key)
    this.map.set(key, { value, expires: this.now() + this.ttlMs })
    while (this.map.size > this.max) this.map.delete(this.map.keys().next().value as string)
  }

  delete(key: string) {
    this.map.delete(key)
  }

  get size() {
    return this.map.size
  }
}
