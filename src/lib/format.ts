export type Lang = 'ar' | 'en'

export function formatIQD(n: number, lang: Lang): string {
  const s = n.toLocaleString('en-US')
  return lang === 'ar' ? `${s} د.ع` : `${s} IQD`
}

export function formatTime(t: string, lang: Lang): string {
  const [h, m] = t.split(':').map(Number)
  const am = h < 12
  const h12 = h % 12 === 0 ? 12 : h % 12
  const mm = String(m).padStart(2, '0')
  return lang === 'ar' ? `${h12}:${mm} ${am ? 'ص' : 'م'}` : `${h12}:${mm} ${am ? 'AM' : 'PM'}`
}

export function parseLocalDate(d: string): Date {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, m - 1, day)
}

export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function formatDate(d: string, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-GB', opts).format(parseLocalDate(d))
}

export function formatDuration(min: number, lang: Lang): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return lang === 'ar' ? `${h} س ${m} د` : `${h}h ${m}m`
}
