'use client'

import { setLanguageAction } from '@/app/actions/lang'
import type { Lang } from '@/lib/i18n'
import { useLangSwitch } from './lang-provider'
import { RubberSegment } from './react-bits/rubber-segment'

const OPTIONS = [
  { value: 'ta', label: 'தமிழ்', lang: 'ta' },
  { value: 'en', label: 'English', lang: 'en' },
]

// Two-option segmented control. The thumb moves on click and the page re-renders in the chosen
// language without a full reload (see LangProvider). Inside a form with a server action, so it
// still works without JavaScript.
export function LanguageToggle({
  label,
  className,
  tone,
}: {
  label: string
  className?: string
  tone?: 'light' | 'dark'
}) {
  const { shown, switchTo } = useLangSwitch()
  return (
    <form action={setLanguageAction} className={className}>
      <RubberSegment
        items={OPTIONS}
        value={shown}
        onSelect={(v) => switchTo(v as Lang)}
        name="lang"
        label={label}
        tone={tone}
      />
    </form>
  )
}
