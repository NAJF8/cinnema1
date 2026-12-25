import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { cinemaName } from '../lib/names'
import { useI18n } from '../i18n'
import { Art } from '../components/Art'
import { Reveal } from '../components/Reveal'
import { ErrorState, Footer, Loader, PageFade } from '../components/Chrome'
import { IconArrow } from '../components/Icons'
import { cinemas, halls } from '../data/seed'
import { formatDate, formatDuration, formatIQD, formatTime, toISODate } from '../lib/format'
import { seatPrice } from '../domain/pricing'
import type { Showtime } from '../domain/types'

const ease = [0.16, 1, 0.3, 1] as const

export default function MovieDetail() {
  const { id = '' } = useParams()
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const movieRes = useAsync(() => api.getMovie(id), [id])
  const stRes = useAsync(() => api.listShowtimes({ movieId: id }), [id])

  const [cinemaId, setCinemaId] = useState<string | null>(null)
  const [date, setDate] = useState<string | null>(null)
  const [showtimeId, setShowtimeId] = useState<string | null>(null)

  const showtimes: Showtime[] = stRes.status === 'ready' ? stRes.data : []
  const availableCinemas = useMemo(() => cinemas.filter((c) => showtimes.some((s) => s.cinemaId === c.id)), [showtimes])
  const dates = useMemo(() => [...new Set(showtimes.filter((s) => s.cinemaId === cinemaId).map((s) => s.date))].sort(), [showtimes, cinemaId])
  const times = useMemo(() => showtimes.filter((s) => s.cinemaId === cinemaId && s.date === date).sort((a, b) => a.time.localeCompare(b.time)), [showtimes, cinemaId, date])

  useEffect(() => {
    if (!cinemaId && availableCinemas.length) setCinemaId(availableCinemas[0].id)
  }, [availableCinemas, cinemaId])
  useEffect(() => {
    if (dates.length && (!date || !dates.includes(date))) setDate(dates[0])
  }, [dates, date])
  useEffect(() => setShowtimeId(null), [cinemaId, date])

  if (movieRes.status === 'loading') return <Loader />
  if (movieRes.status === 'error') return <ErrorState onRetry={movieRes.reload} />
  const movie = movieRes.data
  if (!movie) return (
    <div className="state"><h2 className="display">{t('not_found')}</h2><p>{t('not_found_d')}</p><Link className="btn btn--ghost" to="/movies">{t('browse_movies')}</Link></div>
  )

  const soon = movie.status === 'coming_soon'
  const todayISO = toISODate(new Date())
  const nowHM = new Date().toTimeString().slice(0, 5)
  const chosen = times.find((s) => s.id === showtimeId)
  const chosenHall = chosen ? halls.find((h) => h.id === chosen.hallId) : undefined
  const title = lang === 'ar' ? movie.arabicTitle : movie.title
  const dayLabel = (d: string) => (d === todayISO ? t('today') : d === toISODate(new Date(Date.now() + 864e5)) ? t('tomorrow') : formatDate(d, lang, { weekday: 'short' }))

  return (
    <PageFade className="detail">
      <div className="detail__bg" aria-hidden><Art movie={movie} variant="backdrop" /></div>
      <div className="container">
        <div className="detail__top">
          <motion.div className="detail__poster" initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, ease }}>
            <Art movie={movie} variant="poster" />
          </motion.div>
          <div className="detail__copy">
            <div className="meta">
              {movie.rating && <span className="rating">{movie.rating}</span>}
              <i className="dot" />
              <span>{(lang === 'ar' ? movie.genresAr : movie.genres).join(' · ')}</span>
              <i className="dot" />
              {movie.durationMin > 0 && <span className="num">{formatDuration(movie.durationMin, lang)}</span>}
              {!soon && movie.score > 0 && (<><i className="dot" /><span>★ {movie.score.toFixed(1)}</span></>)}
            </div>
            <Reveal text={title} className="display detail__title" delay={0.1} />
            <p className="display" style={{ fontSize: 22, color: 'var(--mute)' }}>{lang === 'ar' ? movie.title : movie.arabicTitle}</p>
            <motion.p className="detail__syn" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8, ease }}>
              {lang === 'ar' ? movie.synopsisAr : movie.synopsis}
            </motion.p>
            <div className="facts">
              <span>{t('release')}<b>{formatDate(movie.releaseDate, lang, { day: 'numeric', month: 'long', year: 'numeric' })}</b></span>
              <span>{t('language')}<b>{lang === 'ar' ? movie.languageAr : movie.language}</b></span>
              {movie.director && <span>{t('director')}<b>{movie.director}</b></span>}
            </div>
          </div>
        </div>

        {soon ? (
          <div className="empty" style={{ marginBottom: 60 }}>{t('notify')} — {formatDate(movie.releaseDate, lang, { day: 'numeric', month: 'long' })}</div>
        ) : stRes.status === 'loading' ? (
          <div className="booker" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 76 }} />)}
          </div>
        ) : stRes.status === 'error' ? (
          <ErrorState onRetry={stRes.reload} />
        ) : (
          <div className="booker">
            <section className="step" aria-labelledby="s1">
              <div className="step__label"><span className="step__n num">01</span><h2 id="s1">{t('choose_cinema')}</h2></div>
              <div className="seg seg--scroll" role="radiogroup" aria-labelledby="s1">
                {availableCinemas.map((c) => (
                  <button key={c.id} role="radio" aria-checked={cinemaId === c.id} className="opt opt--cinema" onClick={() => setCinemaId(c.id)}>
                    <strong>{cinemaName(c, lang)}</strong>
                    <small>{lang === 'ar' ? c.addressAr : c.address}</small>
                  </button>
                ))}
              </div>
            </section>

            <section className="step" aria-labelledby="s2">
              <div className="step__label"><span className="step__n num">02</span><h2 id="s2">{t('choose_date')}</h2></div>
              <div className="seg seg--scroll" role="radiogroup" aria-labelledby="s2">
                {dates.map((d) => (
                  <button key={d} role="radio" aria-checked={date === d} className="opt" onClick={() => setDate(d)}>
                    <small>{dayLabel(d)}</small>
                    <strong className="num">{formatDate(d, lang)}</strong>
                  </button>
                ))}
              </div>
            </section>

            <section className="step" aria-labelledby="s3">
              <div className="step__label"><span className="step__n num">03</span><h2 id="s3">{t('choose_time')}</h2></div>
              {times.length === 0 ? (
                <div className="empty">{t('no_showtimes')}</div>
              ) : (
                <div className="seg" role="radiogroup" aria-labelledby="s3">
                  {times.map((s) => {
                    const past = s.date === todayISO && s.time <= nowHM
                    const hall = halls.find((h) => h.id === s.hallId)!
                    return (
                      <button key={s.id} role="radio" aria-checked={showtimeId === s.id} disabled={past} className="opt" onClick={() => setShowtimeId(s.id)}>
                        <small>{past ? t('time_passed') : lang === 'ar' ? hall.nameAr : hall.name}</small>
                        <strong className="num">{formatTime(s.time, lang)}</strong>
                      </button>
                    )
                  })}
                </div>
              )}
              <AnimatePresence initial={false}>
                {chosen && chosenHall && (
                  <motion.div key={chosen.id} className="meta" style={{ marginTop: 4 }} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease }}>
                    <span className="chip chip--solid">{lang === 'ar' ? chosenHall.nameAr : chosenHall.name}</span>
                    <span className="chip">{t(`hall_class_${chosenHall.hallClass}` as 'hall_class_regular')}</span>
                    <span className="chip">{t('standard')} {formatIQD(seatPrice('standard', chosenHall.hallClass), lang)}</span>
                    <span className="chip">{t('premium')} {formatIQD(seatPrice('premium', chosenHall.hallClass), lang)}</span>
                    <span className="chip">{t('couple')} {formatIQD(seatPrice('couple', chosenHall.hallClass), lang)}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            <div className="cta-bar">
              <div className="cta-bar__txt">
                {chosen ? (
                  <><b>{formatDate(chosen.date, lang)} · {formatTime(chosen.time, lang)}</b>{lang === 'ar' ? chosenHall?.nameAr : chosenHall?.name}</>
                ) : (
                  <span>{t('select_time_first')}</span>
                )}
              </div>
              <button className="btn btn--red" disabled={!chosen} onClick={() => chosen && nav(`/showtime/${chosen.id}/seats`)}>
                {t('choose_seats')} <IconArrow className="arrow" />
              </button>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </PageFade>
  )
}
