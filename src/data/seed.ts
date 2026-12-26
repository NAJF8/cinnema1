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
    name: 'Regular', nameAr: 'Regular', aisleAfter: 6,
    rows: rows([['A', 'standard', 12, [1, 12]], ...block(5, 12, 'standard', 1), ...block(3, 12, 'premium', 6), ['J', 'premium', 12]]),
  },
  vip: {
    name: 'VIP', nameAr: 'VIP', aisleAfter: 4,
    rows: rows([...block(5, 8, 'premium'), ['F', 'premium', 8]]),
  },
  gold: {
    name: 'Gold Class', nameAr: 'Gold Class', aisleAfter: 3,
    rows: rows([...block(4, 6, 'premium'), ['E', 'premium', 6]]),
  },
  atmos: {
    name: 'Dolby Atmos', nameAr: 'Dolby Atmos', aisleAfter: 7,
    rows: rows([['A', 'standard', 14, [1, 14]], ...block(4, 14, 'standard', 1), ...block(4, 14, 'premium', 5), ['J', 'premium', 12]]),
  },
  max: {
    name: 'MAX', nameAr: 'MAX', aisleAfter: 7,
    rows: rows([['A', 'standard', 14, [1, 14]], ...block(5, 14, 'standard', 1), ...block(4, 14, 'premium', 6), ['K', 'premium', 12]]),
  },
  imax: {
    name: 'IMAX', nameAr: 'IMAX', aisleAfter: 8,
    rows: rows([['A', 'standard', 16, [1, 16]], ...block(5, 16, 'standard', 1), ...block(5, 16, 'premium', 6), ['L', 'premium', 14]]),
  },
  outdoor: {
    name: 'Outdoor', nameAr: 'Outdoor', aisleAfter: 7,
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
      nameAr: `القاعة ${String(i + 1).padStart(2, '0')} · ${t.name}`,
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
    director: 'Anthony & Joe Russo', cast: ['Robert Downey Jr.', 'Chris Hemsworth', 'Pedro Pascal', 'Anthony Mackie', 'Sebastian Stan', 'Letitia Wright', 'Paul Rudd', 'Tom Hiddleston', 'Vanessa Kirby', 'Florence Pugh'], language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'jumanji-open-world', title: 'Jumanji: Open World', arabicTitle: 'جومانجي: العالم المفتوح',
    tagline: '', taglineAr: '',
    synopsis: 'A new adventure in the Jumanji series.', synopsisAr: 'مغامرة جديدة في سلسلة جومانجي.',
    genres: ['Comedy', 'Action', 'Adventure'], genresAr: ['كوميديا','أكشن','مغامرة'], durationMin: 118, rating: '', score: 0,
    releaseDate: '2026-12-11', status: 'now_showing', art: { hue: 32, accentHue: 48, motif: 'sun' },
    director: '', cast: ['Dwayne Johnson', 'Kevin Hart', 'Jack Black', 'Karen Gillan'], language: 'English', formats: ['max'], languageAr: 'الإنجليزية',
  },
  {
    id: 'dune-part-three', title: 'Dune: Part Three', arabicTitle: 'كثيب: الجزء الثالث',
    tagline: '', taglineAr: '',
    synopsis: 'The third chapter of Denis Villeneuve’s Dune saga.', synopsisAr: 'الفصل الثالث من ملحمة كثيب للمخرج دينيس فيلنوف.',
    genres: ['Drama', 'Sci-Fi'], genresAr: ['دراما','خيال علمي'], durationMin: 150, rating: '', score: 0,
    releaseDate: '2026-12-18', status: 'now_showing', art: { hue: 28, accentHue: 40, motif: 'arch' },
    director: 'Denis Villeneuve', cast: ['Timothée Chalamet', 'Zendaya', 'Rebecca Ferguson', 'Javier Bardem', 'Josh Brolin', 'Jason Momoa', 'Florence Pugh', 'Anya Taylor-Joy', 'Robert Pattinson'], language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'avatar-fire-and-ash', title: 'Avatar: Fire and Ash', arabicTitle: 'آفاتار: النار والرماد',
    tagline: '', taglineAr: '',
    synopsis: 'The third film in James Cameron’s Avatar saga.', synopsisAr: 'الفيلم الثالث من سلسلة آفاتار للمخرج جيمس كاميرون.',
    genres: ['Sci-Fi', 'Adventure'], genresAr: ['خيال علمي','مغامرة'], durationMin: 197, rating: 'PG-13', score: 0,
    releaseDate: '2025-12-19', status: 'now_showing', art: { hue: 200, accentHue: 170, motif: 'waves' },
    director: 'James Cameron', cast: ['Sam Worthington', 'Zoe Saldaña', 'Sigourney Weaver', 'Stephen Lang', 'Kate Winslet', 'Oona Chaplin', 'Cliff Curtis'], language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'zootopia-2', title: 'Zootopia 2', arabicTitle: 'زوتوبيا 2',
    tagline: '', taglineAr: '',
    synopsis: 'The return to the animal city of Zootopia.', synopsisAr: 'العودة إلى مدينة الحيوانات زوتوبيا.',
    genres: ['Animation', 'Family', 'Comedy'], genresAr: ['رسوم متحركة','عائلي','كوميديا'], durationMin: 108, rating: 'PG', score: 0,
    releaseDate: '2025-11-26', status: 'now_showing', art: { hue: 160, accentHue: 50, motif: 'lanterns' },
    director: 'Jared Bush & Byron Howard', cast: ['Ginnifer Goodwin', 'Jason Bateman', 'Ke Huy Quan', 'Idris Elba'], language: 'English', formats: ['max'], languageAr: 'الإنجليزية',
  },
  {
    id: 'avengers-secret-wars', title: 'Avengers: Secret Wars', arabicTitle: 'المنتقمون: الحروب السرية',
    tagline: '', taglineAr: '',
    synopsis: 'Coming to the Marvel Cinematic Universe.', synopsisAr: 'قادم من عالم مارفل السينمائي.',
    genres: ['Action', 'Sci-Fi'], genresAr: ['أكشن','خيال علمي'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-12-17', status: 'coming_soon', art: { hue: 265, accentHue: 300, motif: 'grid' },
    director: 'Anthony & Joe Russo', language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'the-batman-part-ii', title: 'The Batman Part II', arabicTitle: 'باتمان: الجزء الثاني',
    tagline: '', taglineAr: '',
    synopsis: 'The sequel to The Batman.', synopsisAr: 'تكملة فيلم ذا باتمان.',
    genres: ['Action', 'Crime'], genresAr: ['أكشن','جريمة'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-10-01', status: 'coming_soon', art: { hue: 220, accentHue: 0, motif: 'skyline' },
    director: 'Matt Reeves', cast: ['Robert Pattinson', 'Colin Farrell', 'Jeffrey Wright'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'spider-man-brand-new-day', title: 'Spider-Man: Brand New Day', arabicTitle: 'سبايدر مان: يوم جديد',
    tagline: '', taglineAr: '',
    synopsis: 'A new chapter for Spider-Man.', synopsisAr: 'فصل جديد في حكاية سبايدر مان.',
    genres: ['Action', 'Adventure', 'Sci-Fi'], genresAr: ['أكشن', 'مغامرة', 'خيال علمي'], durationMin: 130, rating: '', score: 0,
    releaseDate: '2026-07-31', status: 'now_showing', art: { hue: 355, accentHue: 215, motif: 'skyline' },
    director: 'Destin Daniel Cretton', cast: ['Tom Holland', 'Zendaya', 'Jon Bernthal', 'Sadie Sink', 'Mark Ruffalo'], language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'toy-story-5', title: 'Toy Story 5', arabicTitle: 'حكاية لعبة 5',
    tagline: '', taglineAr: '',
    synopsis: 'The toys return for another adventure.', synopsisAr: 'تعود الألعاب في مغامرة جديدة.',
    genres: ['Animation', 'Family', 'Comedy'], genresAr: ['رسوم متحركة', 'عائلي', 'كوميديا'], durationMin: 100, rating: '', score: 0,
    releaseDate: '2026-06-19', status: 'now_showing', art: { hue: 40, accentHue: 200, motif: 'sun' },
    director: '', cast: ['Tom Hanks', 'Tim Allen', 'Joan Cusack', 'Annie Potts', 'Keegan-Michael Key'], language: 'English', formats: ['max'], languageAr: 'الإنجليزية',
  },
  {
    id: 'supergirl', title: 'Supergirl', arabicTitle: 'سوبرغيرل',
    tagline: '', taglineAr: '',
    synopsis: 'The Girl of Steel takes flight on the big screen.', synopsisAr: 'فتاة الفولاذ تحلّق على الشاشة الكبيرة.',
    genres: ['Action', 'Adventure', 'Sci-Fi'], genresAr: ['أكشن', 'مغامرة', 'خيال علمي'], durationMin: 120, rating: '', score: 0,
    releaseDate: '2026-06-26', status: 'now_showing', art: { hue: 215, accentHue: 350, motif: 'tower' },
    director: 'Craig Gillespie', formats: ['imax'], cast: ['Milly Alcock', 'Jason Momoa', 'David Krumholtz', 'Matthias Schoenaerts'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'the-mandalorian-and-grogu', title: 'The Mandalorian & Grogu', arabicTitle: 'ذا ماندالوريان وغروغو',
    tagline: '', taglineAr: '',
    synopsis: 'The bounty hunter and his young apprentice reach the big screen.', synopsisAr: 'صائد الجوائز وتلميذه الصغير يصلان إلى الشاشة الكبيرة.',
    genres: ['Action', 'Adventure', 'Sci-Fi'], genresAr: ['أكشن', 'مغامرة', 'خيال علمي'], durationMin: 130, rating: '', score: 0,
    releaseDate: '2026-05-22', status: 'now_showing', art: { hue: 30, accentHue: 190, motif: 'arch' },
    director: 'Jon Favreau', cast: ['Pedro Pascal', 'Sigourney Weaver', 'Jeremy Allen White'], language: 'English', formats: ['max'], languageAr: 'الإنجليزية',
  },
  {
    id: 'the-odyssey', title: 'The Odyssey', arabicTitle: 'الأوديسة',
    tagline: '', taglineAr: '',
    synopsis: 'An epic retelling of the ancient voyage home.', synopsisAr: 'رواية ملحمية لرحلة العودة الأسطورية.',
    genres: ['Action', 'Adventure', 'Drama'], genresAr: ['أكشن', 'مغامرة', 'دراما'], durationMin: 165, rating: '', score: 0,
    releaseDate: '2026-07-17', status: 'now_showing', art: { hue: 205, accentHue: 35, motif: 'waves' },
    director: 'Christopher Nolan', cast: ['Matt Damon', 'Tom Holland', 'Anne Hathaway', 'Zendaya', 'Robert Pattinson', 'Charlize Theron', 'Lupita Nyong’o', 'Benny Safdie', 'Jon Bernthal'], language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'hunger-games-sunrise-on-the-reaping', title: 'The Hunger Games: Sunrise on the Reaping', arabicTitle: 'ألعاب الجوع: شروق الحصاد',
    tagline: '', taglineAr: '',
    synopsis: 'A new story from the world of the Hunger Games.', synopsisAr: 'قصة جديدة من عالم ألعاب الجوع.',
    genres: ['Action', 'Drama', 'Sci-Fi'], genresAr: ['أكشن', 'دراما', 'خيال علمي'], durationMin: 140, rating: '', score: 0,
    releaseDate: '2026-11-20', status: 'now_showing', art: { hue: 15, accentHue: 45, motif: 'lanterns' },
    director: 'Francis Lawrence', formats: ['imax'], cast: ['Joseph Zada', 'Whitney Peak', 'Ralph Fiennes', 'Elle Fanning'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'super-mario-galaxy-movie', title: 'The Super Mario Galaxy Movie', arabicTitle: 'فيلم سوبر ماريو غالاكسي',
    tagline: '', taglineAr: '',
    synopsis: 'Mario and friends set off across the galaxy.', synopsisAr: 'ماريو وأصدقاؤه في رحلة عبر المجرة.',
    genres: ['Animation', 'Family', 'Adventure'], genresAr: ['رسوم متحركة', 'عائلي', 'مغامرة'], durationMin: 95, rating: '', score: 0,
    releaseDate: '2026-04-03', status: 'now_showing', art: { hue: 255, accentHue: 50, motif: 'grid' },
    director: '', cast: ['Chris Pratt', 'Anya Taylor-Joy', 'Charlie Day', 'Jack Black', 'Keegan-Michael Key', 'Brie Larson'], language: 'English', formats: ['max'], languageAr: 'الإنجليزية',
  },
  {
    id: 'michael', title: 'Michael', arabicTitle: 'مايكل',
    tagline: '', taglineAr: '',
    synopsis: 'The life and music of the King of Pop.', synopsisAr: 'حياة ملك البوب وموسيقاه.',
    genres: ['Drama', 'Music'], genresAr: ['دراما', 'موسيقى'], durationMin: 125, rating: '', score: 0,
    releaseDate: '2026-04-24', status: 'now_showing', art: { hue: 280, accentHue: 45, motif: 'sun' },
    director: 'Antoine Fuqua', formats: ['imax'], cast: ['Jaafar Jackson', 'Colman Domingo', 'Nia Long', 'Miles Teller'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'minions-3', title: 'Minions 3', arabicTitle: 'المينيونز 3',
    tagline: '', taglineAr: '',
    synopsis: 'The Minions are back with more mischief.', synopsisAr: 'يعود المينيونز بمزيد من المقالب.',
    genres: ['Animation', 'Family', 'Comedy'], genresAr: ['رسوم متحركة', 'عائلي', 'كوميديا'], durationMin: 90, rating: '', score: 0,
    releaseDate: '2026-07-01', status: 'now_showing', art: { hue: 52, accentHue: 200, motif: 'lanterns' },
    director: '', cast: ['Steve Carell', 'Pierre Coffin'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'mortal-kombat-ii', title: 'Mortal Kombat II', arabicTitle: 'مورتال كومبات 2',
    tagline: '', taglineAr: '',
    synopsis: 'The tournament continues.', synopsisAr: 'تستمر البطولة.',
    genres: ['Action', 'Fantasy'], genresAr: ['أكشن', 'فانتازيا'], durationMin: 115, rating: '', score: 0,
    releaseDate: '2026-05-15', status: 'now_showing', art: { hue: 0, accentHue: 25, motif: 'tower' },
    director: '', formats: ['imax'], cast: ['Karl Urban', 'Lewis Tan', 'Jessica McNamee', 'Josh Lawson', 'Hiroyuki Sanada'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'moana', title: 'Moana', arabicTitle: 'موانا',
    tagline: '', taglineAr: '',
    synopsis: 'A young voyager answers the call of the ocean.', synopsisAr: 'فتاة شابة تلبّي نداء المحيط.',
    genres: ['Adventure', 'Family', 'Music'], genresAr: ['مغامرة', 'عائلي', 'موسيقى'], durationMin: 115, rating: '', score: 0,
    releaseDate: '2026-07-10', status: 'now_showing', art: { hue: 185, accentHue: 25, motif: 'waves' },
    director: '', cast: ['Dwayne Johnson', 'Catherine Laga’aia'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'star-wars-starfighter', title: 'Star Wars: Starfighter', arabicTitle: 'ستار وورز: ستارفايتر',
    tagline: '', taglineAr: '',
    synopsis: 'A new Star Wars adventure.', synopsisAr: 'مغامرة جديدة من حرب النجوم.',
    genres: ['Action', 'Adventure', 'Sci-Fi'], genresAr: ['أكشن', 'مغامرة', 'خيال علمي'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-05-28', status: 'coming_soon', art: { hue: 230, accentHue: 10, motif: 'grid' },
    director: '', cast: ['Ryan Gosling', 'Mia Goth', 'Matt Smith', 'Aaron Pierre'], language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'shrek-5', title: 'Shrek 5', arabicTitle: 'شريك 5',
    tagline: '', taglineAr: '',
    synopsis: 'The ogre returns.', synopsisAr: 'يعود الغول الأخضر.',
    genres: ['Animation', 'Family', 'Comedy'], genresAr: ['رسوم متحركة', 'عائلي', 'كوميديا'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-06-30', status: 'coming_soon', art: { hue: 110, accentHue: 55, motif: 'sun' },
    director: '', cast: ['Mike Myers', 'Eddie Murphy', 'Cameron Diaz', 'Antonio Banderas', 'Zendaya'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'frozen-iii', title: 'Frozen III', arabicTitle: 'ملكة الثلج 3',
    tagline: '', taglineAr: '',
    synopsis: 'The sisters of Arendelle return.', synopsisAr: 'تعود أختا أرينديل.',
    genres: ['Animation', 'Family', 'Adventure'], genresAr: ['رسوم متحركة', 'عائلي', 'مغامرة'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-11-24', status: 'coming_soon', art: { hue: 195, accentHue: 280, motif: 'arch' },
    director: '', cast: ['Kristen Bell', 'Idina Menzel', 'Josh Gad', 'Jonathan Groff'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'project-hail-mary', title: 'Project Hail Mary', arabicTitle: 'مشروع هيل ماري',
    tagline: '', taglineAr: '',
    synopsis: 'A lone astronaut wakes up with a mission to save Earth.', synopsisAr: 'رائد فضاء وحيد يستيقظ ومعه مهمة إنقاذ الأرض.',
    genres: ['Sci-Fi', 'Adventure', 'Drama'], genresAr: ['خيال علمي', 'مغامرة', 'دراما'], durationMin: 140, rating: '', score: 0,
    releaseDate: '2026-03-20', status: 'now_showing', art: { hue: 210, accentHue: 40, motif: 'tower' },
    director: 'Phil Lord & Christopher Miller', cast: ['Ryan Gosling', 'Sandra Hüller', 'Milana Vayntrub', 'Ken Leung'], language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'the-devil-wears-prada-2', title: 'The Devil Wears Prada 2', arabicTitle: 'الشيطان يرتدي برادا 2',
    tagline: '', taglineAr: '',
    synopsis: 'The fashion world returns.', synopsisAr: 'يعود عالم الأزياء.',
    genres: ['Comedy', 'Drama'], genresAr: ['كوميديا', 'دراما'], durationMin: 120, rating: '', score: 0,
    releaseDate: '2026-05-01', status: 'now_showing', art: { hue: 330, accentHue: 20, motif: 'skyline' },
    director: '', cast: ['Meryl Streep', 'Anne Hathaway', 'Emily Blunt', 'Stanley Tucci'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'scream-7', title: 'Scream 7', arabicTitle: 'سكريم 7',
    tagline: '', taglineAr: '',
    synopsis: 'Ghostface is back.', synopsisAr: 'يعود القاتل المقنّع.',
    genres: ['Horror'], genresAr: ['رعب'], durationMin: 110, rating: '', score: 0,
    releaseDate: '2026-02-27', status: 'now_showing', art: { hue: 0, accentHue: 350, motif: 'grid' },
    director: '', cast: ['Neve Campbell', 'Courteney Cox', 'Isabel May', 'Matthew Lillard'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'hoppers', title: 'Hoppers', arabicTitle: 'هوبرز',
    tagline: '', taglineAr: '',
    synopsis: 'A nature adventure with an unexpected twist.', synopsisAr: 'مغامرة في الطبيعة بمنعطف غير متوقع.',
    genres: ['Animation', 'Family', 'Comedy'], genresAr: ['رسوم متحركة', 'عائلي', 'كوميديا'], durationMin: 100, rating: '', score: 0,
    releaseDate: '2026-03-06', status: 'now_showing', art: { hue: 120, accentHue: 60, motif: 'lanterns' },
    director: '', cast: ['Piper Curda', 'Bobby Moynihan', 'Jon Hamm'], language: 'English', formats: ['max'], languageAr: 'الإنجليزية',
  },
  {
    id: 'ice-age-boiling-point', title: 'Ice Age: Boiling Point', arabicTitle: 'العصر الجليدي: نقطة الغليان',
    tagline: '', taglineAr: '',
    synopsis: 'The herd faces a new adventure.', synopsisAr: 'القطيع أمام مغامرة جديدة.',
    genres: ['Animation', 'Family', 'Comedy'], genresAr: ['رسوم متحركة', 'عائلي', 'كوميديا'], durationMin: 95, rating: '', score: 0,
    releaseDate: '2026-02-05', status: 'now_showing', art: { hue: 190, accentHue: 30, motif: 'waves' },
    director: '', cast: ['Ray Romano', 'John Leguizamo', 'Denis Leary', 'Simon Pegg'], language: 'English', formats: ['max'], languageAr: 'الإنجليزية',
  },
  {
    id: 'masters-of-the-universe', title: 'Masters of the Universe', arabicTitle: 'سادة الكون',
    tagline: '', taglineAr: '',
    synopsis: 'He-Man defends Eternia on the big screen.', synopsisAr: 'هي-مان يدافع عن إترنيا على الشاشة الكبيرة.',
    genres: ['Action', 'Adventure', 'Fantasy'], genresAr: ['أكشن', 'مغامرة', 'فانتازيا'], durationMin: 125, rating: '', score: 0,
    releaseDate: '2026-06-05', status: 'now_showing', art: { hue: 275, accentHue: 45, motif: 'arch' },
    director: '', cast: ['Nicholas Galitzine', 'Camila Mendes', 'Jared Leto', 'Alison Brie', 'Idris Elba'], language: 'English', formats: ['max'], languageAr: 'الإنجليزية',
  },
  {
    id: 'scary-movie', title: 'Scary Movie', arabicTitle: 'فيلم مخيف',
    tagline: '', taglineAr: '',
    synopsis: 'The spoof franchise returns.', synopsisAr: 'تعود سلسلة المحاكاة الساخرة.',
    genres: ['Comedy', 'Horror'], genresAr: ['كوميديا', 'رعب'], durationMin: 95, rating: '', score: 0,
    releaseDate: '2026-06-12', status: 'now_showing', art: { hue: 55, accentHue: 5, motif: 'sun' },
    director: '', cast: ['Anna Faris', 'Regina Hall', 'Marlon Wayans', 'Shawn Wayans'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'evil-dead-burn', title: 'Evil Dead Burn', arabicTitle: 'إيفل ديد: بيرن',
    tagline: '', taglineAr: '',
    synopsis: 'The nightmare continues.', synopsisAr: 'تستمر الكوابيس.',
    genres: ['Horror'], genresAr: ['رعب'], durationMin: 100, rating: '', score: 0,
    releaseDate: '2026-07-10', status: 'now_showing', art: { hue: 10, accentHue: 0, motif: 'tower' },
    director: '', language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'clayface', title: 'Clayface', arabicTitle: 'كلايفيس',
    tagline: '', taglineAr: '',
    synopsis: 'A DC villain takes centre stage.', synopsisAr: 'شرير من عالم دي سي في دور البطولة.',
    genres: ['Horror', 'Action'], genresAr: ['رعب', 'أكشن'], durationMin: 110, rating: '', score: 0,
    releaseDate: '2026-09-11', status: 'now_showing', art: { hue: 95, accentHue: 160, motif: 'skyline' },
    director: '', cast: ['Tom Rhys Harries'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'resident-evil', title: 'Resident Evil', arabicTitle: 'ريزيدنت إيفل',
    tagline: '', taglineAr: '',
    synopsis: 'A fresh take on the survival-horror saga.', synopsisAr: 'رؤية جديدة لسلسلة رعب البقاء.',
    genres: ['Horror', 'Action', 'Sci-Fi'], genresAr: ['رعب', 'أكشن', 'خيال علمي'], durationMin: 115, rating: '', score: 0,
    releaseDate: '2026-09-18', status: 'now_showing', art: { hue: 350, accentHue: 120, motif: 'grid' },
    director: '', formats: ['imax'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'coyote-vs-acme', title: 'Coyote vs. Acme', arabicTitle: 'كويوتي ضد أكمي',
    tagline: '', taglineAr: '',
    synopsis: 'The Coyote takes on Acme in court.', synopsisAr: 'الكويوتي يواجه شركة أكمي في المحكمة.',
    genres: ['Animation', 'Comedy', 'Family'], genresAr: ['رسوم متحركة', 'كوميديا', 'عائلي'], durationMin: 90, rating: '', score: 0,
    releaseDate: '2026-08-28', status: 'now_showing', art: { hue: 25, accentHue: 210, motif: 'sun' },
    director: '', cast: ['Will Forte', 'Lana Condor', 'John Cena', 'Martin Short'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'wuthering-heights', title: 'Wuthering Heights', arabicTitle: 'مرتفعات ويذرينغ',
    tagline: '', taglineAr: '',
    synopsis: 'A stormy love story on the moors.', synopsisAr: 'قصة حب عاصفة على المرتفعات.',
    genres: ['Drama', 'Romance'], genresAr: ['دراما', 'رومانسية'], durationMin: 130, rating: '', score: 0,
    releaseDate: '2026-02-13', status: 'now_showing', art: { hue: 240, accentHue: 20, motif: 'waves' },
    director: '', cast: ['Margot Robbie', 'Jacob Elordi'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'the-hunt-for-gollum', title: 'The Lord of the Rings: The Hunt for Gollum', arabicTitle: 'سيد الخواتم: مطاردة غولوم',
    tagline: '', taglineAr: '',
    synopsis: 'A new journey in Middle-earth.', synopsisAr: 'رحلة جديدة في الأرض الوسطى.',
    genres: ['Action', 'Adventure', 'Fantasy'], genresAr: ['أكشن', 'مغامرة', 'فانتازيا'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-12-17', status: 'coming_soon', art: { hue: 130, accentHue: 45, motif: 'arch' },
    director: 'Andy Serkis', language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'man-of-tomorrow', title: 'Man of Tomorrow', arabicTitle: 'رجل الغد',
    tagline: '', taglineAr: '',
    synopsis: 'The next Superman chapter.', synopsisAr: 'الفصل القادم من سوبرمان.',
    genres: ['Action', 'Sci-Fi', 'Adventure'], genresAr: ['أكشن', 'خيال علمي', 'مغامرة'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-07-09', status: 'coming_soon', art: { hue: 215, accentHue: 0, motif: 'tower' },
    director: 'James Gunn', cast: ['David Corenswet', 'Nicholas Hoult', 'Rachel Brosnahan'], language: 'English', formats: ['imax'], languageAr: 'الإنجليزية',
  },
  {
    id: 'the-batman', title: 'The Batman', arabicTitle: 'ذا باتمان',
    tagline: '', taglineAr: '',
    synopsis: 'Batman hunts a killer in Gotham in this special IMAX return.', synopsisAr: 'باتمان يلاحق قاتلاً في غوثام، في عودة خاصة على شاشات آي ماكس.',
    genres: ['Action', 'Crime', 'Drama'], genresAr: ['أكشن', 'جريمة', 'دراما'], durationMin: 176, rating: 'PG-13', score: 0,
    releaseDate: '2026-12-25', status: 'now_showing', art: { hue: 18, accentHue: 0, motif: 'skyline' },
    director: 'Matt Reeves', formats: ['imax'], cast: ['Robert Pattinson', 'Zoë Kravitz', 'Paul Dano', 'Colin Farrell', 'Jeffrey Wright', 'John Turturro'], language: 'English', languageAr: 'الإنجليزية',
  },
  {
    id: 'the-hunt-for-gollum', title: 'The Hunt for Gollum', arabicTitle: 'مطاردة غولوم',
    tagline: '', taglineAr: '',
    synopsis: 'A new Middle-earth adventure follows the hunt for Gollum.', synopsisAr: 'مغامرة جديدة من الأرض الوسطى تتبع مطاردة غولوم.',
    genres: ['Fantasy', 'Adventure'], genresAr: ['فانتازيا', 'مغامرة'], durationMin: 0, rating: '', score: 0,
    releaseDate: '2027-12-17', status: 'coming_soon', art: { hue: 95, accentHue: 45, motif: 'arch' },
    director: 'Andy Serkis', formats: ['imax'], language: 'English', languageAr: 'الإنجليزية',
  },
]
