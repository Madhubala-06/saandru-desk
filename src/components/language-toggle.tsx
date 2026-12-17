import { setLanguageAction } from '@/app/actions/lang'
import type { Lang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const OPTIONS: { value: Lang; label: string }[] = [
  { value: 'ta', label: 'தமிழ்' },
  { value: 'en', label: 'English' },
]

// Two-option segmented control. Each option is a submit button of a tiny form, so it works
// without JavaScript and the server re-renders the page in the chosen language.
export function LanguageToggle({ lang, label, className }: { lang: Lang; label: string; className?: string }) {
  return (
    <form action={setLanguageAction} className={className}>
      <div
        role="group"
        aria-label={label}
        className="inline-flex rounded-md border border-line bg-white p-0.5 text-[13px]"
      >
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="submit"
            name="lang"
            value={o.value}
            lang={o.value}
            aria-pressed={lang === o.value}
            className={cn(
              'min-h-9 rounded-sm px-2.5 font-medium sm:min-h-7',
              lang === o.value ? 'bg-zinc-900 text-white' : 'text-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </form>
  )
}
