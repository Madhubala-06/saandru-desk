import clsx from 'clsx'
import type { ComponentProps, ReactNode } from 'react'

// Tamil label with a small English helper underneath or beside it.
export function Bi({
  ta,
  en,
  inline = false,
  className,
}: {
  ta: string
  en: string
  inline?: boolean
  className?: string
}) {
  if (inline)
    return (
      <span className={className}>
        <span lang="ta">{ta}</span>{' '}
        <span className="text-[0.8em] font-normal text-muted" lang="en">
          · {en}
        </span>
      </span>
    )
  return (
    <span className={clsx('flex flex-col', className)}>
      <span lang="ta">{ta}</span>
      <span className="text-xs font-normal text-muted" lang="en">
        {en}
      </span>
    </span>
  )
}

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section className={clsx('rounded-xl border border-line bg-white', className)} {...props} />
}

export function CardHeader({
  title,
  en,
  icon,
  right,
}: {
  title: string
  en: string
  icon?: ReactNode
  right?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        {icon && <span className="text-brand-700">{icon}</span>}
        <Bi ta={title} en={en} />
      </h2>
      {right}
    </div>
  )
}

type Tone = 'neutral' | 'brand' | 'red' | 'amber' | 'green' | 'slate'

const toneClass: Record<Tone, string> = {
  neutral: 'bg-gray-100 text-gray-800 border-gray-200',
  brand: 'bg-brand-50 text-brand-800 border-brand-200',
  red: 'bg-red-50 text-red-800 border-red-200',
  amber: 'bg-amber-50 text-amber-900 border-amber-200',
  green: 'bg-green-50 text-green-800 border-green-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
}

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

const buttonBase =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60'

export const buttonStyles = {
  primary: clsx(buttonBase, 'bg-brand-700 text-white hover:bg-brand-800'),
  approve: clsx(buttonBase, 'bg-green-700 text-white hover:bg-green-800'),
  danger: clsx(buttonBase, 'bg-red-700 text-white hover:bg-red-800'),
  warn: clsx(buttonBase, 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'),
  secondary: clsx(buttonBase, 'border border-line bg-white text-ink hover:bg-gray-50'),
  ghost: clsx(buttonBase, 'min-h-10 px-3 text-brand-700 hover:bg-brand-50'),
}

export function Field({
  label,
  en,
  htmlFor,
  hint,
  children,
}: {
  label: string
  en: string
  htmlFor: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        <Bi ta={label} en={en} inline />
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  )
}

export const inputStyles =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-ink placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200'

export function Alert({
  tone,
  icon,
  children,
}: {
  tone: 'red' | 'amber' | 'green' | 'brand'
  icon?: ReactNode
  children: ReactNode
}) {
  return (
    <div
      role={tone === 'red' ? 'alert' : 'status'}
      className={clsx('flex gap-3 rounded-lg border px-4 py-3 text-sm', toneClass[tone])}
    >
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-lg bg-gray-200/70', className)} />
}
