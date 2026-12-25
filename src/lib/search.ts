import type { Movie } from '../domain/types'

/** Lower-cases and folds Arabic spelling variants (أ/إ/آ→ا, ى→ي, ة→ه, diacritics) so searches match however the user types them. */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // tashkeel + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function movieHaystack(m: Movie): string {
  return fold([m.title, m.arabicTitle, m.tagline, m.taglineAr, ...m.genres, ...m.genresAr].join(' '))
}

/** Every word of the query must appear (as a prefix of a word or anywhere for 3+ letters). */
export function matches(m: Movie, query: string): boolean {
  const q = fold(query)
  if (!q) return true
  const hay = movieHaystack(m)
  return q.split(' ').every((w) => hay.includes(w))
}

export type Sort = 'default' | 'az' | 'duration' | 'newest'

export function sortMovies(list: Movie[], sort: Sort, lang: 'ar' | 'en'): Movie[] {
  if (sort === 'default') return list
  const out = [...list]
  const name = (m: Movie) => (lang === 'ar' ? m.arabicTitle : m.title)
  if (sort === 'az') out.sort((a, b) => name(a).localeCompare(name(b), lang))
  if (sort === 'duration') out.sort((a, b) => b.durationMin - a.durationMin)
  if (sort === 'newest') out.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
  return out
}

/** Genre list as [englishKey, arabicLabel] pairs, most common first. */
export function genreOptions(list: Movie[]): { key: string; ar: string; en: string }[] {
  const count = new Map<string, { ar: string; n: number }>()
  for (const m of list) m.genres.forEach((g, i) => count.set(g, { ar: m.genresAr[i] ?? g, n: (count.get(g)?.n ?? 0) + 1 }))
  return [...count.entries()].sort((a, b) => b[1].n - a[1].n).map(([key, v]) => ({ key, en: key, ar: v.ar }))
}
