import { formatRupees } from '@/lib/format'
import { translator, type Lang } from '@/lib/i18n'
import { Note } from './ui'

// Compares the VAO's observed income with the declared income (flagged above 20%).
export function IncomeDiffNote({
  declared,
  observed,
  flagged,
  percent,
  direction,
  lang = 'ta',
  className,
}: {
  declared: number
  observed: number
  flagged: boolean
  percent: number
  direction: 'higher' | 'lower' | 'same'
  lang?: Lang
  className?: string
}) {
  const { t } = translator(lang)
  if (!flagged)
    return (
      <Note tone="green" className={className}>
        {t('diff.ok', { p: percent })}
      </Note>
    )
  const vars = { obs: formatRupees(observed), dec: formatRupees(declared), p: percent }
  return (
    <Note tone="amber" className={className}>
      <p>{direction === 'lower' ? t('diff.lower', vars) : t('diff.higher', vars)}</p>
      <p className="text-[13px] opacity-80">{t('diff.note')}</p>
    </Note>
  )
}
