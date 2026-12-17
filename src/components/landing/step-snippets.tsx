import { Check, FileWarning, Mic, TriangleAlert, X } from 'lucide-react'
import { DOCS } from '@/lib/documents'
import { formatRupees } from '@/lib/format'
import { translator, type Lang } from '@/lib/i18n'
import { landingT } from '@/lib/i18n-landing'
import { RECOMMENDATION_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'

// Small static pieces of the real app UI, one per workflow step, shown on the landing page's
// step cards. Built from the app's own labels; data from the demo seed.

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'overflow-hidden rounded-xl border border-white/10 bg-white text-ink shadow-[0_20px_60px_-20px_rgba(0,0,0,0.7)]',
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2 text-[12px] font-medium text-muted">
        {title}
        <span className="font-mono text-[10px]">REV-103</span>
      </div>
      <div className="p-4 text-[13px]">{children}</div>
    </div>
  )
}

export function DocCheckSnippet({ lang }: { lang: Lang }) {
  const l = landingT(lang)
  const { t } = translator(lang)
  const docs: [keyof typeof DOCS, boolean][] = [
    ['PHOTO', true],
    ['AADHAAR', true],
    ['RATION_CARD', true],
    ['SELF_DECLARATION', true],
  ]
  return (
    <Panel title={l('snip.docs')}>
      <ul className="flex flex-col gap-1.5">
        {docs.map(([code, ok]) => (
          <li key={code} className="flex items-center gap-2">
            {ok ? <Check size={14} className="text-green-700" /> : <X size={14} className="text-red-700" />}
            {DOCS[code][lang]}
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-line pt-3">
        <div className="mb-1.5 text-[12px] font-medium text-muted">{l('snip.names')}</div>
        <ul className="flex flex-col gap-1.5">
          {[
            { doc: lang === 'ta' ? 'ஆதார்' : 'Aadhaar', name: 'Ponnammal M', ok: true },
            { doc: lang === 'ta' ? 'குடும்ப அட்டை' : 'Ration card', name: 'Ponnuthai M', ok: false },
          ].map((r) => (
            <li key={r.name} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="w-24 shrink-0 text-muted">{r.doc}</span>
              <span className="whitespace-nowrap">{r.name}</span>
              {r.ok ? (
                <span className="ml-auto text-green-700">{t('name.match')}</span>
              ) : (
                <span className="ml-auto inline-flex items-center gap-1 font-medium text-red-700">
                  <FileWarning size={13} />
                  {t('name.mismatch')}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

export function FieldSnippet({ lang }: { lang: Lang }) {
  const l = landingT(lang)
  return (
    <Panel title={l('snip.notes')}>
      <p lang="ta" className="rounded-md border border-zinc-300 px-3 py-2 leading-relaxed">
        {lang === 'ta' ? 'கணவர், இரண்டு மகள்கள். கணவர் கட்டட வேலை கூலி, நாள் ஒன்றுக்கு ரூ.500…' : l('snip.notesText')}
      </p>
      <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[12px] text-red-800">
        <Mic size={13} />
        <span className="size-1.5 animate-pulse rounded-full bg-red-600" />
        0:07
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
        <div>
          <div className="text-[12px] text-muted">{l('snip.declared')}</div>
          <div className="font-medium tabular-nums">{formatRupees(42000)}</div>
        </div>
        <div>
          <div className="text-[12px] text-muted">{l('snip.observed')}</div>
          <div className="font-medium tabular-nums">{formatRupees(72000)}</div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-amber-800">
        <TriangleAlert size={13} />
        {l('snip.flag')}
      </div>
    </Panel>
  )
}

export function ReviewSnippet({ lang }: { lang: Lang }) {
  const l = landingT(lang)
  return (
    <Panel title={l('snip.summary')}>
      <div className="rounded-md border border-brand-200 bg-brand-50 p-3">
        <div className="mb-1 flex items-center gap-2 text-[11px] font-medium text-brand-800">
          <span className="rounded-xs border border-brand-200 bg-white px-1 font-mono text-[10px]">AI</span>
          {lang === 'ta' ? 'AI பரிந்துரை' : 'AI suggestion'}
        </div>
        <p lang={lang} className="leading-relaxed whitespace-pre-line">
          {l('snip.summaryText')}
        </p>
      </div>
      <div className="mt-3 text-[12px] font-medium text-muted">{l('snip.recommend')}</div>
      <div className="mt-1.5 flex flex-col gap-1.5">
        {(['APPROVE', 'RETURN', 'REJECT'] as const).map((r, i) => (
          <span key={r} className="flex items-center gap-2">
            <span
              className={cn(
                'flex size-3.5 items-center justify-center rounded-full border',
                i === 0 ? 'border-brand-700' : 'border-zinc-300',
              )}
            >
              {i === 0 && <span className="size-1.5 rounded-full bg-brand-700" />}
            </span>
            {RECOMMENDATION_LABELS[r][lang]}
          </span>
        ))}
      </div>
    </Panel>
  )
}

export function DecisionSnippet({ lang }: { lang: Lang }) {
  const l = landingT(lang)
  return (
    <Panel title={l('snip.letter')}>
      <p lang="ta" className="leading-relaxed text-zinc-600">
        அன்புள்ள பாத்திமா பீ.,
        <br />
        தங்கள் விண்ணப்பம் பரிசீலிக்கப்பட்டது. கள ஆய்வின்படி தங்கள் குடும்ப ஆண்டு வருமானம் ரூ.72,000…
      </p>
      <div className="relative mt-4 overflow-hidden rounded-md bg-brand-700 px-4 py-2.5 text-center text-sm font-medium text-white">
        <span className="landing-hold-fill absolute inset-y-0 left-0 bg-white/20" />
        <span className="relative">{l('snip.hold')}</span>
      </div>
    </Panel>
  )
}
