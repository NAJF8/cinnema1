import type { Cinema, Hall, Movie } from '../domain/types'

/**
 * Demo seed. All titles, people and venues are fictional. In production this
 * file is replaced by API responses with the same shapes (see api/repository).
 */
type RowSpec = Hall['rows'][number]
const rows = (specs: [string, RowSpec['type'], number, number[]?][]): RowSpec[] => specs.map(([label, type, count, disabled]) => ({ label, type, count, disabled }))
const L = 'ABCDEFGHIJKLMNOP'
const block = (n: number, count: number, type: RowSpec['type'], from = 0) => Array.from({ length: n }, (_, i) => [L[from + i], type, count] as [string, RowSpec['type'], number])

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
      rows: t.rows,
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
    id: 'ashes-of-babylon',
    title: 'Ashes of Babylon',
    arabicTitle: 'رماد بابل',
    tagline: 'Some cities never stop burning in memory.',
    taglineAr: 'بعض المدن لا تكفّ عن الاشتعال في الذاكرة.',
    synopsis:
      'An archaeologist returns to the ruins of her childhood and finds a door that was never meant to be opened — and a night that rewrites the history of the river.',
    synopsisAr:
      'تعود عالمة آثار إلى أطلال طفولتها فتجد بابًا لم يكن يُفترض أن يُفتح، وليلةً تعيد كتابة تاريخ النهر.',
    genres: ['Epic', 'Mystery'],
    genresAr: ['ملحمي', 'غموض'],
    durationMin: 148,
    rating: 'PG-13',
    score: 8.6,
    releaseDate: '2026-12-18',
    status: 'now_showing',
    art: { hue: 18, accentHue: 38, motif: 'arch' },
    director: 'Demo Director',
    language: 'Arabic',
    languageAr: 'العربية',
  },
  {
    id: 'midnight-tigris',
    title: 'Midnight Tigris',
    arabicTitle: 'دجلة منتصف الليل',
    tagline: 'The river remembers everyone.',
    taglineAr: 'النهر يتذكّر الجميع.',
    synopsis:
      'A night ferry, six strangers, and a secret carried across the water. A slow-burning thriller set on a single evening in Baghdad.',
    synopsisAr:
      'عبّارة ليلية وستة غرباء وسرّ يعبر الماء. فيلم تشويق هادئ يدور في مساء واحد من بغداد.',
    genres: ['Thriller', 'Drama'],
    genresAr: ['تشويق', 'دراما'],
    durationMin: 119,
    rating: 'R',
    score: 8.1,
    releaseDate: '2026-12-11',
    status: 'now_showing',
    art: { hue: 210, accentHue: 190, motif: 'waves' },
    director: 'Demo Director',
    language: 'Arabic',
    languageAr: 'العربية',
  },
  {
    id: 'last-date-palm',
    title: 'The Last Date Palm',
    arabicTitle: 'آخر نخلة',
    tagline: 'A family. A grove. One summer to save it.',
    taglineAr: 'عائلة. بستان. صيف واحد لإنقاذه.',
    synopsis:
      'In the south, a grandfather and his granddaughter fight to keep the last palm grove alive against drought and developers.',
    synopsisAr:
      'في الجنوب، يقاتل جدٌّ وحفيدته لإبقاء آخر بستان نخيل حيًّا في وجه الجفاف والمطوّرين.',
    genres: ['Family', 'Drama'],
    genresAr: ['عائلي', 'دراما'],
    durationMin: 104,
    rating: 'PG',
    score: 8.9,
    releaseDate: '2026-12-04',
    status: 'now_showing',
    art: { hue: 96, accentHue: 48, motif: 'sun' },
    director: 'Demo Director',
    language: 'Arabic',
    languageAr: 'العربية',
  },
  {
    id: 'neon-baghdad',
    title: 'Neon Baghdad 2099',
    arabicTitle: 'بغداد نيون 2099',
    tagline: 'The oldest city. The newest sky.',
    taglineAr: 'أقدم مدينة. أحدث سماء.',
    synopsis:
      'A courier in a floating Round City carries one parcel across a skyline of light — and the machines are listening.',
    synopsisAr:
      'ساعٍ في مدينة مدوّرة عائمة يحمل طردًا واحدًا عبر أفق من الضوء، والآلات تُصغي.',
    genres: ['Sci‑Fi', 'Action'],
    genresAr: ['خيال علمي', 'أكشن'],
    durationMin: 132,
    rating: 'PG-13',
    score: 7.8,
    releaseDate: '2026-12-20',
    status: 'now_showing',
    art: { hue: 300, accentHue: 190, motif: 'skyline' },
    director: 'Demo Director',
    language: 'Arabic / English',
    languageAr: 'العربية / الإنجليزية',
  },
  {
    id: 'marsh-lanterns',
    title: 'Marsh Lanterns',
    arabicTitle: 'فوانيس الأهوار',
    tagline: 'Follow the light home.',
    taglineAr: 'اتبع الضوء إلى البيت.',
    synopsis:
      'On the reed islands of the southern marshes, a boy lights a lantern each night for a brother who left. One night, the water answers.',
    synopsisAr:
      'على جزر القصب في الأهوار الجنوبية، يُضيء صبيٌّ فانوسًا كل ليلة لأخٍ رحل. وفي ليلة، يجيبه الماء.',
    genres: ['Fantasy', 'Family'],
    genresAr: ['فانتازيا', 'عائلي'],
    durationMin: 97,
    rating: 'G',
    score: 8.4,
    releaseDate: '2026-12-13',
    status: 'now_showing',
    art: { hue: 168, accentHue: 44, motif: 'lanterns' },
    director: 'Demo Director',
    language: 'Arabic',
    languageAr: 'العربية',
  },
  {
    id: 'the-minaret-code',
    title: 'The Minaret Code',
    arabicTitle: 'شيفرة المئذنة',
    tagline: 'Every tower keeps a secret.',
    taglineAr: 'كل مئذنة تحفظ سرًّا.',
    synopsis:
      'A cryptographer and a retired detective follow a trail of numbers carved into old towers across the country.',
    synopsisAr:
      'خبيرة تشفير ومحقق متقاعد يتتبّعان أرقامًا محفورة في أبراج قديمة عبر البلاد.',
    genres: ['Mystery', 'Adventure'],
    genresAr: ['غموض', 'مغامرة'],
    durationMin: 126,
    rating: 'PG-13',
    score: 7.6,
    releaseDate: '2026-12-06',
    status: 'now_showing',
    art: { hue: 48, accentHue: 14, motif: 'tower' },
    director: 'Demo Director',
    language: 'Arabic',
    languageAr: 'العربية',
  },
  {
    id: 'ziggurat',
    title: 'Ziggurat',
    arabicTitle: 'الزقّورة',
    tagline: 'Rise.',
    taglineAr: 'اصعد.',
    synopsis: 'A visionary period epic about the people who raised the first stairway to the sky.',
    synopsisAr: 'ملحمة تاريخية عن الذين بنوا أول سُلّم إلى السماء.',
    genres: ['Epic', 'History'],
    genresAr: ['ملحمي', 'تاريخي'],
    durationMin: 155,
    rating: 'PG-13',
    score: 0,
    releaseDate: '2027-01-15',
    status: 'coming_soon',
    art: { hue: 28, accentHue: 8, motif: 'tower' },
    director: 'Demo Director',
    language: 'Arabic',
    languageAr: 'العربية',
  },
  {
    id: 'static-city',
    title: 'Static City',
    arabicTitle: 'مدينة التشويش',
    tagline: 'Signal lost.',
    taglineAr: 'انقطعت الإشارة.',
    synopsis: 'When every screen in the city goes dark, one radio operator hears a voice from the past.',
    synopsisAr: 'حين تنطفئ كل الشاشات في المدينة، يسمع مشغّل راديو صوتًا من الماضي.',
    genres: ['Sci‑Fi', 'Thriller'],
    genresAr: ['خيال علمي', 'تشويق'],
    durationMin: 111,
    rating: 'PG-13',
    score: 0,
    releaseDate: '2027-01-29',
    status: 'coming_soon',
    art: { hue: 240, accentHue: 330, motif: 'grid' },
    director: 'Demo Director',
    language: 'Arabic',
    languageAr: 'العربية',
  },
  {
    id: 'saffron-road',
    title: 'Saffron Road',
    arabicTitle: 'طريق الزعفران',
    tagline: 'Every road leads to a table.',
    taglineAr: 'كل طريق يقود إلى مائدة.',
    synopsis: 'Three generations cross the country by road to reach a wedding — and one very stubborn recipe.',
    synopsisAr: 'ثلاثة أجيال تقطع البلاد بالسيارة للوصول إلى عرس، ومعها وصفة عنيدة.',
    genres: ['Comedy', 'Road'],
    genresAr: ['كوميديا', 'رحلة'],
    durationMin: 108,
    rating: 'PG',
    score: 0,
    releaseDate: '2027-02-12',
    status: 'coming_soon',
    art: { hue: 36, accentHue: 350, motif: 'sun' },
    director: 'Demo Director',
    language: 'Arabic',
    languageAr: 'العربية',
  },
]
