import { wordDiff } from '@/lib/word-diff'
import { cn } from '@/lib/utils'

// Read-only word diff "AI suggestion → final text", adapted from React Bits "Rewrite Diff"
// (MIT + Commons Clause, see README). The original is an interactive accept / reject reviewer
// built on `motion`; here it only shows what the officer changed, so it has no state, no
// animation and no client JavaScript. Removed words are struck through in red, added words are
// tinted green, and screen readers hear "removed" / "added" before each change.
export function RewriteDiff({
  original,
  revised,
  labels,
  className,
  lang = 'ta',
}: {
  original: string
  revised: string
  labels: { removed: string; added: string }
  className?: string
  lang?: string
}) {
  const parts = wordDiff(original.trim(), revised.trim())
  return (
    <p className={cn('break-words whitespace-pre-wrap', className)} lang={lang}>
      {parts.map((p, i) => {
        if (!p.changed) return <span key={i}>{p.before}</span>
        const del = p.before.trim()
        const ins = p.after.trim()
        return (
          <span key={i}>
            {del && (
              <del className="rounded-xs bg-red-50 px-0.5 text-red-800 decoration-red-400/70 [box-decoration-break:clone]">
                <span className="sr-only">{labels.removed}: </span>
                {p.before}
              </del>
            )}
            {del && ins && ' '}
            {ins && (
              <ins className="rounded-xs bg-green-50 px-0.5 text-green-900 no-underline [box-decoration-break:clone]">
                <span className="sr-only">{labels.added}: </span>
                {p.after}
              </ins>
            )}
          </span>
        )
      })}
    </p>
  )
}
