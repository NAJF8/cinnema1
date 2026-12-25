import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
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

type Tab = 'now' | 'imax' | 'soon'

export default function Browse() {
  const { t, lang } = useI18n()
  const { cinemaId, date, setDate } = useApp()
  const [tab, setTab] = useState<Tab>('now')
  const movies = useAsync(() => api.listMovies(), [])
  const shows = useAsync(() => api.listShowtimes({ cinemaId, date }), [cinemaId, date])
  const flow = useBookFlow()

  const list = useMemo(() => {
    if (movies.status !== 'ready') return []
    if (tab === 'soon') return movies.data.filter((m) => m.status === 'coming_soon')
    const now = movies.data.filter((m) => m.status === 'now_showing')
    if (shows.status !== 'ready') return now
    const byMovie = new Map<string, string[]>()
    for (const s of shows.data) byMovie.set(s.movieId, [...(byMovie.get(s.movieId) ?? []), halls.find((h) => h.id === s.hallId)!.hallClass])
    return now.filter((m) => (tab === 'imax' ? byMovie.get(m.id)?.includes('imax') : byMovie.has(m.id)))
  }, [movies, shows, tab])

  if (movies.status === 'error') return <ErrorState onRetry={movies.reload} />
  const feature = movies.status === 'ready' ? movies.data.find((m) => m.status === 'now_showing') : undefined
  const fTitle = feature ? (lang === 'ar' ? feature.arabicTitle : feature.title) : ''

  return (
    <PageFade className="browse">
      <section className="bhero" aria-label={fTitle}>
        {feature && <Art movie={feature} variant="backdrop" />}
        <div className="bhero__shade" />
        {feature && (
          <div className="bhero__txt container">
            <h1 className="display">{fTitle}</h1>
            <button className="btn btn--red bhero__cta" onClick={() => flow.open(feature)}>{t('book_now')}</button>
          </div>
        )}
      </section>

      <div className="btabs" role="tablist" aria-label={t('nav_movies')}>
        <button role="tab" aria-selected={tab === 'soon'} onClick={() => setTab('soon')}>{t('coming_soon')}</button>
        <button role="tab" aria-selected={tab === 'imax'} className="btabs__imax" onClick={() => setTab('imax')}>IMAX</button>
        <button role="tab" aria-selected={tab === 'now'} onClick={() => setTab('now')}>{t('now_showing')}</button>
      </div>
      {tab !== 'soon' && (
        <div className="container"><DateStrip value={date} onChange={setDate} label={t('select_another_date')} /></div>
      )}

      <div className="container bgrid" role="tabpanel">
        {movies.status === 'loading' || (tab !== 'soon' && shows.status === 'loading')
          ? Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '2/3.3' }} />)
          : list.length === 0
            ? <p className="empty" style={{ gridColumn: '1/-1' }}>{t('no_shows_today')}</p>
            : list.map((m, i) => <PosterTile key={m.id} movie={m} index={i} onShowtimes={() => flow.open(m)} />)}
      </div>
      {flow.node}
      <Footer />
    </PageFade>
  )
}

function PosterTile({ movie, index, onShowtimes }: { movie: Movie; index: number; onShowtimes: () => void }) {
  const { t, lang } = useI18n()
  const soon = movie.status === 'coming_soon'
  const title = lang === 'ar' ? movie.arabicTitle : movie.title
  const genres = (lang === 'ar' ? movie.genresAr : movie.genres).slice(0, 3)
  return (
    <motion.article className="ptile" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: Math.min(index, 6) * 0.05, ease: [0.16, 1, 0.3, 1] }}>
      <Link to={`/movie/${movie.id}`} className="ptile__poster" aria-label={title}>
        <Art movie={movie} variant="poster" />
        {soon && <span className="chip chip--solid ptile__badge">{formatDate(movie.releaseDate, lang)}</span>}
      </Link>
      <div className="ptile__genres">{genres.map((g) => <span key={g}>{g}</span>)}</div>
      <h3 className="ptile__title">{title}</h3>
      {movie.durationMin > 0 && <p className="ptile__meta num">{formatDuration(movie.durationMin, lang)}</p>}
      {!soon && <button className="btn btn--red ptile__btn" onClick={onShowtimes}>{t('showtimes_btn')}</button>}
    </motion.article>
  )
}
