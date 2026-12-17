// Formatting helpers. All times are shown in India Standard Time.

const dateTimeFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
})

const dateFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function formatDateTimeIST(d: Date): string {
  return `${dateTimeFmt.format(d)} IST`
}

export function formatDateIST(d: Date): string {
  return dateFmt.format(d)
}

export function formatRupees(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return `₹${n.toLocaleString('en-IN')}`
}

export function daysLeftLabel(days: number): { ta: string; en: string } {
  if (days < 0) return { ta: `${Math.abs(days)} நாள் தாமதம்`, en: `${Math.abs(days)}d overdue` }
  if (days === 0) return { ta: 'இன்றே கடைசி நாள்', en: 'Due today' }
  return { ta: `${days} நாள் உள்ளது`, en: `${days}d left` }
}
