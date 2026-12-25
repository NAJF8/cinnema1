import type { Cinema } from '../domain/types'
import type { Lang } from './format'

/** Brand + venue, e.g. "Iraqi Cinema — Iraq Mall". */
export function cinemaName(c: Cinema, lang: Lang): string {
  return lang === 'ar' ? `السينما العراقية — ${c.nameAr}` : `Iraqi Cinema — ${c.name}`
}
