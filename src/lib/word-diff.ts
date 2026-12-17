// Word-level diff between an AI suggestion and the text the officer finally saved.
//
// The tokenizer and the longest-common-subsequence walk are adapted from React Bits
// "Rewrite Diff" (https://reactbits.dev, MIT + Commons Clause, see README). Tokens are runs of
// letters, digits and combining marks (\p{M}), so Tamil vowel signs stay attached to their
// letters, plus whitespace runs and single punctuation characters.

export type DiffPart = { before: string; after: string; changed: boolean }

const MAX_CELLS = 1_000_000

export function tokens(text: string): string[] {
  return text.match(/\s+|[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*|[^\s]/gu) ?? []
}

// Browsers send textarea and hidden-field text with CRLF line breaks; text built on the server
// uses LF. Compare and diff on LF only, so a line break is never counted as an edit.
export const normalizeNewlines = (text: string) => text.replace(/\r\n?/g, '\n')

// True when the officer kept the text as it was (ignoring line-break style and outer spaces).
export function sameText(a: string, b: string): boolean {
  return normalizeNewlines(a).trim() === normalizeNewlines(b).trim()
}

export function wordDiff(original: string, revised: string): DiffPart[] {
  const a = tokens(normalizeNewlines(original))
  const b = tokens(normalizeNewlines(revised))
  const parts: DiffPart[] = []
  // Merge neighbours of the same kind; a lone space between two changes joins them into one.
  const push = (before: string, after: string) => {
    const changed = before !== after
    const last = parts[parts.length - 1]
    if (last && last.changed === changed) {
      last.before += before
      last.after += after
    } else if (changed && last && parts.length > 1 && !last.before.trim()) {
      const prev = parts[parts.length - 2]
      prev.before += last.before + before
      prev.after += last.before + after
      parts.pop()
    } else {
      parts.push({ before, after, changed })
    }
  }

  let i = 0
  let j = 0
  let m = a.length
  let n = b.length
  while (i < m && j < n && a[i] === b[j]) {
    i++
    j++
  }
  if (i) push(a.slice(0, i).join(''), b.slice(0, j).join(''))
  while (m > i && n > j && a[m - 1] === b[n - 1]) {
    m--
    n--
  }
  const cols = n - j + 1
  const rows = m - i + 1
  if (rows * cols > MAX_CELLS || i === m || j === n) {
    if (i < m || j < n) push(a.slice(i, m).join(''), b.slice(j, n).join(''))
  } else {
    const lengths = new Uint32Array(rows * cols)
    const at = (x: number, y: number) => (m - x) * cols + n - y
    for (let x = m - 1; x >= i; x--)
      for (let y = n - 1; y >= j; y--)
        lengths[at(x, y)] =
          a[x] === b[y] ? 1 + lengths[at(x + 1, y + 1)] : Math.max(lengths[at(x + 1, y)], lengths[at(x, y + 1)])
    while (i < m || j < n) {
      if (i < m && j < n && a[i] === b[j]) push(a[i++], b[j++])
      else if (j === n || (i < m && lengths[at(i + 1, j)] >= lengths[at(i, j + 1)])) push(a[i++], '')
      else push('', b[j++])
    }
  }
  if (m < a.length) push(a.slice(m).join(''), b.slice(n).join(''))
  return parts
}

// Number of changed spans, for a short summary such as "3 changes".
export function changeCount(parts: DiffPart[]): number {
  return parts.filter((p) => p.changed).length
}
