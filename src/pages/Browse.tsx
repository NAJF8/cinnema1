import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { useI18n } from '../i18n'
import { useApp } from '../state/app'
import { Art } from '../components/Art'
import { DateStrip, useBookFlow } from '../components/BookFlow'
import { ErrorState, Footer, PageFade } from '../components/Chrome'
import { halls } from '../data/seed'
import { formatDate, formatDuration } from '../lib/format'
import type { Movie } from '../domain/types'
import { genreOptions } from '../lib/search'
import { FavButton } from '../components/FavButton'

type Tab = 'now' | 'max' | 'imax' | 'soon'
interface Info { formats: string[]; next?: string }

export default function Browse() {
  const { t, lang } = useI18n()
  const { cinemaId, date, setDate } = useApp()
  const [tab, setTab] = useState<Tab>('now')
  const [genre, setGenre] = useState<string | null>(null)
  const movies = useAsync(() => api.listMovies(), [])
  const shows = useAsync(() => api.listShowtimes({ cinemaId, date }), [cinemaId, date])
  const flow = useBookFlow()

  // Per-title facts for the chosen cinema and day: which screen formats it plays on and the next start time.
  const info = useMemo(() => {
    const out = new Map<string, Info>()
    if (shows.status !== 'ready') return out
    const today = new Date()
    const isToday = date === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const nowHM = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`
    for (const s of shows.data) {
      const cur = out.get(s.movieId) ?? { formats: [] }
      const cls = halls.find((h) => h.id === s.hallId)!.hallClass
      if ((cls === 'imax' || cls === 'max') && !cur.formats.includes(cls)) cur.formats.push(cls)
      if ((!isToday || s.time > nowHM) && (!cur.next || s.time < cur.next)) cur.next = s.time
      out.set(s.movieId, cur)
    }
    return out
  }, [shows, date])

  const base = useMemo(() => {
    if (movies.status !== 'ready') return []
    if (tab === 'soon') return movies.data.filter((m) => m.status === 'coming_soon').sort((x, y) => x.releaseDate.localeCompare(y.releaseDate))
    const now = movies.data.filter((m) => m.status === 'now_showing')
    if (shows.status !== 'ready') return now
    return now.filter((m) => (tab === 'imax' || tab === 'max' ? info.get(m.id)?.formats.includes(tab) : info.has(m.id)))
  }, [movies, shows, tab, info])
  const genres = useMemo(() => genreOptions(base).slice(0, 8), [base])
  const list = useMemo(() => (genre ? base.filter((m) => m.genres.includes(genre)) : base), [base, genre])
  const pick = (k: Tab) => { setTab(k); setGenre(null) }

  if (movies.status === 'error') return <ErrorState onRetry={movies.reload} />

  return (
    <PageFade className="browse">
      {movies.status === 'ready' && <Hero movies={[...movies.data.filter((m) => m.status === 'now_showing')].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate)).slice(0, 6)} onBook={flow.open} />}

      <div className="btabs" role="tablist" aria-label={t('nav_movies')}>
        <button role="tab" aria-selected={tab === 'soon'} onClick={() => pick('soon')}>{t('coming_soon')}</button>
        <button role="tab" aria-selected={tab === 'max'} className="btabs__max" onClick={() => pick('max')}>MAX</button>
        <button role="tab" aria-selected={tab === 'imax'} className="btabs__imax" onClick={() => pick('imax')}>IMAX</button>
        <button role="tab" aria-selected={tab === 'now'} onClick={() => pick('now')}>{t('now_showing')}</button>
      </div>
      {tab !== 'soon' && (
        <div className="container"><DateStrip value={date} onChange={setDate} label={t('select_another_date')} /></div>
      )}

      {genres.length > 1 && (
        <div className="container">
          <div className="gchips bgenres" role="group" aria-label={t('genre')}>
            <button type="button" aria-pressed={genre === null} onClick={() => setGenre(null)}>{t('all')}</button>
            {genres.map((g) => <button key={g.key} type="button" aria-pressed={genre === g.key} onClick={() => setGenre(genre === g.key ? null : g.key)}>{lang === 'ar' ? g.ar : g.en}</button>)}
          </div>
        </div>
      )}

      <div className="container bgrid" role="tabpanel">
        {movies.status === 'loading' || (tab !== 'soon' && shows.status === 'loading')
          ? Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '2/3.3' }} />)
          : list.length === 0
            ? <p className="empty" style={{ gridColumn: '1/-1' }}>{t('no_shows_today')}</p>
            : list.map((m, i) => <PosterTile key={m.id} movie={m} index={i} info={info.get(m.id)} onShowtimes={() => flow.open(m)} />)}
      </div>
      {flow.node}
      <Footer />
    </PageFade>
  )
}

function PosterTile({ movie, index, info, onShowtimes }: { movie: Movie; index: number; info?: Info; onShowtimes: () => void }) {
  const { t, lang } = useI18n()
  const soon = movie.status === 'coming_soon'
  const isNew = !soon && Date.now() - Date.parse(movie.releaseDate) < 21 * 864e5
  const title = lang === 'ar' ? movie.arabicTitle : movie.title
  const genres = (lang === 'ar' ? movie.genresAr : movie.genres).slice(0, 3)
  return (
    <motion.article className="ptile" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: Math.min(index, 6) * 0.05, ease: [0.16, 1, 0.3, 1] }}>
      <Link to={`/movie/${movie.id}`} className="ptile__poster" aria-label={title}>
        <Art movie={movie} variant="poster" />
        {soon && <span className="chip chip--solid ptile__badge">{formatDate(movie.releaseDate, lang)}</span>}
        {isNew && <span className="chip chip--solid ptile__badge">{t('new_badge')}</span>}
        {!soon && info && info.formats.length > 0 && <span className="ptile__fmt">{info.formats.map((f) => <i key={f} className={`fmt fmt--${f}`}>{f === 'imax' ? 'IMAX' : 'MAX'}</i>)}</span>}
      </Link>
      <FavButton movieId={movie.id} title={title} />
      <div className="ptile__genres">{genres.map((g) => <span key={g}>{g}</span>)}</div>
      <h3 className="ptile__title">{title}</h3>
      {movie.durationMin > 0 && <p className="ptile__meta num">{formatDuration(movie.durationMin, lang)}</p>}
      {!soon && info?.next && <p className="ptile__next">{t('next_show')} <b className="num">{info.next}</b></p>}
      {!soon && <button className="btn btn--red ptile__btn" onClick={onShowtimes}>{t('showtimes_btn')}</button>}
    </motion.article>
  )
}

function Hero({ movies, onBook }: { movies: Movie[]; onBook: (m: Movie) => void }) {
  const { t, lang } = useI18n()
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [hold, setHold] = useState(false)
  const n = movies.length
  const go = (to: number, d: number) => { setDir(d); setI((to + n) % n) }
  useEffect(() => {
    if (reduce || hold || n < 2) return
    const id = window.setInterval(() => { if (!document.hidden) go(i + 1, 1) }, 5000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, hold, reduce, n])
  if (!n) return null
  const m = movies[i]
  const title = lang === 'ar' ? m.arabicTitle : m.title
  const rtl = lang === 'ar'
  return (
    <section className="bhero" aria-roledescription="carousel" aria-label={t('now_showing')} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <AnimatePresence initial={false} custom={dir} mode="popLayout">
        <motion.div
          key={m.id}
          className="bhero__slide"
          custom={dir}
          initial={{ opacity: 0, x: reduce ? 0 : (rtl ? -1 : 1) * dir * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: reduce ? 0 : (rtl ? 1 : -1) * dir * 40 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          drag={n > 1 ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.25}
          onDragStart={() => setHold(true)}
          onDragEnd={(_, info) => {
            setHold(false)
            if (Math.abs(info.offset.x) > 50) go(i + (info.offset.x < 0 ? 1 : -1) * (rtl ? -1 : 1), info.offset.x < 0 ? 1 : -1)
          }}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} / ${n}`}
        >
          <div className="bhero__bg" aria-hidden><Art movie={m} variant="poster" /></div>
          <div className="bhero__shade" />
          <div className="bhero__row container">
            <Link to={`/movie/${m.id}`} className="bhero__poster" aria-label={title}><Art movie={m} variant="poster" /></Link>
            <div className="bhero__txt">
              <h2 className="display">{title}</h2>
              <button className="btn btn--red bhero__cta" onClick={() => onBook(m)}>{t('book_now')}</button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="bhero__dots">
        {movies.map((x, k) => (
          <button key={x.id} aria-label={`${k + 1} / ${n}`} aria-current={k === i} onClick={() => go(k, k > i ? 1 : -1)}><i /></button>
        ))}
      </div>
    </section>
  )
}
