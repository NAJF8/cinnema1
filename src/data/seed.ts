import type { Cinema, Hall, Movie } from '../domain/types'

/**
 * Demo seed. All titles, people and venues are fictional. In production this
 * file is replaced by API responses with the same shapes (see api/repository).
 */
type RowSpec = Hall['rows'][number]
const rows = (specs: [string, RowSpec['type'], number, number[]?][]): RowSpec[] => specs.map(([label, type, count, disabled]) => ({ label, type, count, disabled }))
const L = 'ABCDEFGHIJKLMNOP'
const block = (n: number, count: number, type: RowSpec['type'], from = 0) => Array.from({ length: n }, (_, i) => [L[from + i], type, count] as [string, RowSpec['type'], number])

/** Two wheelchair spaces on either side of the aisle in a middle row (step-free access), companions beside them. */
function withAccessible(rs: RowSpec[], aisleAfter: number): RowSpec[] {
  const target = Math.floor(rs.length * 0.5)
  return rs.map((r, i) => (i === target && r.type !== 'couple' && r.count > aisleAfter + 1 ? { ...r, accessible: [aisleAfter, aisleAfter + 1] } : r))
}

/**
 * Hall templates by class. The classes come from Iraqi Cinema's own list of
 * halls; seat counts and layouts are DEMO placeholders until real plans are
 * supplied (replace by editing these templates or loading real data).
 */
const TEMPLATES: Record<Hall['hallClass'], { name: string; nameAr: string; aisleAfter: number; rows: RowSpec[] }> = {
  regular: {
    name: 'Regular', nameAr: 'عادية', aisleAfter: 6,
    rows: rows([['A', 'standard', 12, [1, 12]], ...block(5, 12, 'standard', 1), ...block(3, 12, 'premium', 6), ['J', 'premium', 12]]),
  },
  vip: {
    name: 'VIP', nameAr: 'VIP', aisleAfter: 4,
    rows: rows([...block(5, 8, 'premium'), ['F', 'premium', 8]]),
  },
  gold: {
    name: 'Gold Class', nameAr: 'غولد كلاس', aisleAfter: 3,
    rows: rows([...block(4, 6, 'premium'), ['E', 'premium', 6]]),
  },
  atmos: {
    name: 'Dolby Atmos', nameAr: 'أتموس', aisleAfter: 7,
    rows: rows([['A', 'standard', 14, [1, 14]], ...block(4, 14, 'standard', 1), ...block(4, 14, 'premium', 5), ['J', 'premium', 12]]),
  },
  max: {
    name: 'MAX', nameAr: 'ماكس', aisleAfter: 7,
    rows: rows([['A', 'standard', 14, [1, 14]], ...block(5, 14, 'standard', 1), ...block(4, 14, 'premium', 6), ['K', 'premium', 12]]),
  },
  imax: {
    name: 'I MAX', nameAr: 'آي ماكس', aisleAfter: 8,
    rows: rows([['A', 'standard', 16, [1, 16]], ...block(5, 16, 'standard', 1), ...block(5, 16, 'premium', 6), ['L', 'premium', 14]]),
  },
  outdoor: {
    name: 'Outdoor', nameAr: 'سينما مفتوحة', aisleAfter: 7,
    rows: rows([...block(6, 14, 'standard')]),
  },
}

const venue = (slug: string, name: string, nameAr: string, city: string, cityAr: string, classes: Hall['hallClass'][]) => ({ slug, name, nameAr, city, cityAr, classes })

/** Venues from Iraqi Cinema's Linktree. Hall assignment per venue is demo data. */
const VENUES = [
  venue('iraq-mall', 'Iraq Mall', 'العراق مول', 'Baghdad', 'بغداد', ['regular', 'vip', 'gold', 'atmos', 'imax', 'max']),
  venue('jadriya-mall', 'Jadriya Mall', 'الجادرية مول', 'Baghdad', 'بغداد', ['regular', 'vip']),
  venue('dream-city', 'Dream City Mall', 'دريم سيتي مول', 'Baghdad', 'بغداد', ['regular', 'vip', 'atmos']),
  venue('dijlah-village', 'Dijlah Village', 'قرية دجلة', 'Baghdad', 'بغداد', ['regular', 'vip', 'outdoor']),
  venue('baghdad-boulevard', 'Baghdad Boulevard', 'بغداد بوليفارد', 'Baghdad', 'بغداد', ['regular', 'vip', 'max']),
  venue('baghdad-mall', 'Baghdad Mall', 'بغداد مول', 'Baghdad', 'بغداد', ['regular', 'vip']),
  venue('amiria-mall', 'Amiria Mall', 'مول العامرية', 'Baghdad', 'بغداد', ['regular']),
  venue('alharith-mall', 'Alharith Mall', 'مول الحارث', 'Baghdad', 'بغداد', ['regular', 'vip']),
  venue('almansour-mall', 'Almansour Mall', 'مول المنصور', 'Baghdad', 'بغداد', ['regular', 'vip', 'gold']),
  venue('babylon-mall', 'Babylon Mall', 'بابلون مول', 'Baghdad', 'بغداد', ['regular', 'vip']),
  venue('zayoona-mall', 'Zayoona Mall', 'مول زيونة', 'Baghdad', 'بغداد', ['regular']),
  venue('cairo-mall', 'Cairo Mall', 'مول القاهرة', 'Baghdad', 'بغداد', ['regular', 'vip']),
]

export const halls: Hall[] = VENUES.flatMap((v) => {
  const counters: Partial<Record<Hall['hallClass'], number>> = {}
  return v.classes.map((c, i) => {
    const t = TEMPLATES[c]
    counters[c] = (counters[c] ?? 0) + 1
    return {
      id: `hall-${v.slug}-${c}`,
      cinemaId: `cinema-${v.slug}`,
      name: `Hall ${String(i + 1).padStart(2, '0')} · ${t.name}`,
      nameAr: `القاعة ${String(i + 1).padStart(2, '0')} · ${t.nameAr}`,
      hallClass: c,
      aisleAfter: t.aisleAfter,
      rows: withAccessible(t.rows, t.aisleAfter),
    }
  })
})

export const cinemas: Cinema[] = VENUES.map((v) => ({
  id: `cinema-${v.slug}`,
  name: v.name,
  nameAr: v.nameAr,
  city: v.city,
  cityAr: v.cityAr,
  address: `${v.name}, ${v.city}, Iraq`,
  addressAr: `${v.nameAr}، ${v.cityAr}، العراق`,
  hallIds: halls.filter((h) => h.cinemaId === `cinema-${v.slug}`).map((h) => h.id),
}))

export const movies: Movie[] = [
  {
    id: 'avengers-doomsday', title: 'Avengers: Doomsday', arabicTitle: 'المنتقمون: يوم القيامة',
    tagline: '', taglineAr: '',
    synopsis: 'The next chapter of the Marvel Cinematic Universe.', synopsisAr: 'الفصل القادم من عالم مارفل السينمائي.',
    genres: ['Action', 'Adventure', 'Sci-Fi'], genresAr: ['أكشن','مغامرة','خيال علمي'], durationMin: 150, rating: '', score: 0,
    releaseDate: '2026-12-18', status: 'now_showing', art: { hue: 140, accentHue: 120, motif: 'tower' },
    director: 'Anthony & Joe Russo', language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'jumanji-open-world', title: 'Jumanji: Open World', arabicTitle: 'جومانجي: العالم المفتوح',
    tagline: '', taglineAr: '',
    synopsis: 'A new adventure in the Jumanji series.', synopsisAr: 'مغامرة جديدة في سلسلة جومانجي.',
    genres: ['Comedy', 'Action', 'Adventure'], genresAr: ['كوميديا','أكشن','مغامرة'], durationMin: 118, rating: '', score: 0,
    releaseDate: '2026-12-11', status: 'now_showing', art: { hue: 32, accentHue: 48, motif: 'sun' },
    director: '', language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'dune-part-three', title: 'Dune: Part Three', arabicTitle: 'كثيب: الجزء الثالث',
    tagline: '', taglineAr: '',
    synopsis: 'The third chapter of Denis Villeneuve’s Dune saga.', synopsisAr: 'الفصل الثالث من ملحمة كثيب للمخرج دينيس فيلنوف.',
    genres: ['Drama', 'Sci-Fi'], genresAr: ['دراما','خيال علمي'], durationMin: 150, rating: '', score: 0,
    releaseDate: '2026-12-18', status: 'now_showing', art: { hue: 28, accentHue: 40, motif: 'arch' },
    director: 'Denis Villeneuve', language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'avatar-fire-and-ash', title: 'Avatar: Fire and Ash', arabicTitle: 'آفاتار: النار والرماد',
    tagline: '', taglineAr: '',
    synopsis: 'The third film in James Cameron’s Avatar saga.', synopsisAr: 'الفيلم الثالث من سلسلة آفاتار للمخرج جيمس كاميرون.',
    genres: ['Sci-Fi', 'Adventure'], genresAr: ['خيال علمي','مغامرة'], durationMin: 197, rating: 'PG-13', score: 0,
    releaseDate: '2025-12-19', status: 'now_showing', art: { hue: 200, accentHue: 170, motif: 'waves' },
    director: 'James Cameron', language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'zootopia-2', title: 'Zootopia 2', arabicTitle: 'زوتوبيا 2',
    tagline: '', taglineAr: '',
    synopsis: 'The return to the animal city of Zootopia.', synopsisAr: 'العودة إلى مدينة الحيوانات زوتوبيا.',
    genres: ['Animation', 'Family', 'Comedy'], genresAr: ['رسوم متحركة','عائلي','كوميديا'], durationMin: 108, rating: 'PG', score: 0,
    releaseDate: '2025-11-26', status: 'now_showing', art: { hue: 160, accentHue: 50, motif: 'lanterns' },
    director: 'Jared Bush & Byron Howard', language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'avengers-secret-wars', title: 'Avengers: Secret Wars', arabicTitle: 'المنتقمون: الحروب السرية',
    tagline: '', taglineAr: '',
    synopsis: 'Coming to the Marvel Cinematic Universe.', synopsisAr: 'قادم من عالم مارفل السينمائي.',
    genres: ['Action', 'Sci-Fi'], genresAr: ['أكشن','خيال علمي'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-12-17', status: 'coming_soon', art: { hue: 265, accentHue: 300, motif: 'grid' },
    director: 'Anthony & Joe Russo', language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'the-batman-part-ii', title: 'The Batman Part II', arabicTitle: 'باتمان: الجزء الثاني',
    tagline: '', taglineAr: '',
    synopsis: 'The sequel to The Batman.', synopsisAr: 'تكملة فيلم ذا باتمان.',
    genres: ['Action', 'Crime'], genresAr: ['أكشن','جريمة'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-10-01', status: 'coming_soon', art: { hue: 220, accentHue: 0, motif: 'skyline' },
    director: 'Matt Reeves', language: 'English', languageAr: 'الإنجليزية',
  },
]
