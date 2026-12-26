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
import { FavButton } from '../components/FavButton'
import { TrailerButton } from '../components/Trailer'
import { cinemas, halls } from '../data/seed'
import { useApp } from '../state/app'
import { formatDate, formatDuration, formatIQD, formatTime, toISODate } from '../lib/format'
import { seatPrice } from '../domain/pricing'
import type { HallClass, Showtime } from '../domain/types'
import { MovieCard } from '../components/MovieCard'

const ease = [0.16, 1, 0.3, 1] as const

export default function MovieDetail() {
  const { id = '' } = useParams()
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const movieRes = useAsync(() => api.getMovie(id), [id])
  const stRes = useAsync(() => api.listShowtimes({ movieId: id }), [id])
  const allRes = useAsync(() => api.listMovies(), [])
  const [fmt, setFmt] = useState<HallClass | 'all'>('all')
  const [note, setNote] = useState<string | null>(null)

  const cinemaId = useApp((x) => x.cinemaId)
  const appDate = useApp((x) => x.date)
  const setAppDate = useApp((x) => x.setDate)
  const [date, setDateLocal] = useState<string | null>(null)
  const [showtimeId, setShowtimeId] = useState<string | null>(null)
  const setDate = (d: string) => { setDateLocal(d); setAppDate(d) }

  const showtimes: Showtime[] = stRes.status === 'ready' ? stRes.data : []
  const dates = useMemo(() => [...new Set(showtimes.filter((s) => s.cinemaId === cinemaId).map((s) => s.date))].sort(), [showtimes, cinemaId])
  const times = useMemo(() => showtimes.filter((s) => s.cinemaId === cinemaId && s.date === date).sort((a, b) => a.time.localeCompare(b.time)), [showtimes, cinemaId, date])

  useEffect(() => {
    if (dates.length && (!date || !dates.includes(date))) setDateLocal(dates.includes(appDate) ? appDate : dates[0])
  }, [dates, date, appDate])
  useEffect(() => { setShowtimeId(null); setFmt('all') }, [cinemaId, date])
  useEffect(() => { setNote(null); window.scrollTo(0, 0) }, [id])

  if (movieRes.status === 'loading') return <Loader />
  if (movieRes.status === 'error') return <ErrorState onRetry={movieRes.reload} />
  const movie = movieRes.data
  if (!movie) return (
    <div className="state"><h2 className="display">{t('not_found')}</h2><p>{t('not_found_d')}</p><Link className="btn btn--ghost" to="/movies">{t('browse_movies')}</Link></div>
  )

  const soon = movie.status === 'coming_soon'
  const todayISO = toISODate(new Date())
  const nowHM = new Date().toTimeString().slice(0, 5)
  const classOf = (s: Showtime) => halls.find((h) => h.id === s.hallId)!.hallClass
  const classes = [...new Set(times.map(classOf))]
  const shown = fmt === 'all' ? times : times.filter((s) => classOf(s) === fmt)
  const chosen = times.find((s) => s.id === showtimeId)
  const daysLeft = Math.max(0, Math.ceil((Date.parse(movie.releaseDate) - Date.now()) / 864e5))
  const similar = allRes.status === 'ready' ? allRes.data.filter((m) => m.id !== movie.id && m.genres.some((g) => movie.genres.includes(g))).sort((a, b) => b.genres.filter((g) => movie.genres.includes(g)).length - a.genres.filter((g) => movie.genres.includes(g)).length).slice(0, 8) : []
  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: lang === 'ar' ? movie.arabicTitle : movie.title, url })
      else { await navigator.clipboard.writeText(url); setNote(t('link_copied')) }
    } catch { /* cancelled */ }
  }
  const chosenHall = chosen ? halls.find((h) => h.id === chosen.hallId) : undefined
  const title = lang === 'ar' ? movie.arabicTitle : movie.title
  const dayLabel = (d: string) => (d === todayISO ? t('today') : d === toISODate(new Date(Date.now() + 864e5)) ? t('tomorrow') : formatDate(d, lang, { weekday: 'short' }))

  return (
    <PageFade className="detail">
      <div className="detail__bg" aria-hidden><div className="blurbg"><Art movie={movie} variant="poster" /></div></div>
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
            {movie.formats && movie.formats.length > 0 && <div className="detail__fmts">{movie.formats.map((f) => <i key={f} className={`fmt fmt--${f}`}>{f === 'imax' ? 'IMAX' : 'MAX'}</i>)}</div>}
            <Reveal text={title} className="display detail__title" delay={0.1} />
            <p className="display" style={{ fontSize: 22, color: 'var(--mute)' }}>{lang === 'ar' ? movie.title : movie.arabicTitle}</p>
            <motion.p className="detail__syn" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8, ease }}>
              {lang === 'ar' ? movie.synopsisAr : movie.synopsis}
            </motion.p>
            <div className="detail__actions">
              <TrailerButton movie={movie} />
              <FavButton movieId={movie.id} title={title} className="favbtn--inline" />
              <button type="button" className="btn btn--ghost" onClick={share}>{t('share')}</button>
            </div>
            {note && <p className="accsec__ok" role="status">{note}</p>}
            <div className="facts">
              <span>{t('release')}<b>{formatDate(movie.releaseDate, lang, { day: 'numeric', month: 'long', year: 'numeric' })}</b></span>
              <span>{t('language')}<b>{lang === 'ar' ? movie.languageAr : movie.language}</b></span>
              {movie.director && <span>{t('director')}<b>{movie.director}</b></span>}
            </div>
          </div>
        </div>

        {movie.cast && movie.cast.length > 0 && (
          <section className="cast" aria-labelledby="cast-h">
            <h2 id="cast-h" className="favh">{t('cast')}</h2>
            <ul className="cast__row">
              {movie.cast.map((n) => (
                <li key={n}>
                  <span className="cast__ph" aria-hidden><svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><circle cx="12" cy="8" r="4.2" /><path d="M3.5 21c.7-4.4 4.2-6.6 8.5-6.6s7.8 2.2 8.5 6.6z" /></svg></span>
                  <span className="cast__n" dir="ltr">{n}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {soon ? (
          <div className="empty detail__soon" style={{ marginBottom: 24 }}>
            <b className="num">{daysLeft > 0 ? t('days_left', daysLeft) : t('soon_now')}</b>
            <span>{t('notify')} — {formatDate(movie.releaseDate, lang, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </div>
        ) : stRes.status === 'loading' ? (
          <div className="booker" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 76 }} />)}
          </div>
        ) : stRes.status === 'error' ? (
          <ErrorState onRetry={stRes.reload} />
        ) : (
          dates.length === 0 ? (
            <div className="empty" style={{ marginBottom: 60 }}>
              <p>{t('not_in_cinema', cinemaName(cinemas.find((c) => c.id === cinemaId)!, lang))}</p>
              <Link className="btn btn--ghost" to="/cinemas">{t('tab_cinemas')}</Link>
            </div>
          ) : (
          <div className="booker">
            <section className="step" aria-labelledby="s2">
              <div className="step__label"><span className="step__n num">01</span><h2 id="s2">{t('choose_date')}</h2></div>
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
              <div className="step__label"><span className="step__n num">02</span><h2 id="s3">{t('choose_time')}</h2></div>
              <p className="booker__cin">{cinemaName(cinemas.find((c) => c.id === cinemaId)!, lang)} · <Link to="/cinemas">{t('change')}</Link></p>
              {classes.length > 1 && (
                <div className="gchips" role="group" aria-label={t('screen_type')}>
                  <button type="button" aria-pressed={fmt === 'all'} onClick={() => setFmt('all')}>{t('all')}</button>
                  {classes.map((c) => <button key={c} type="button" aria-pressed={fmt === c} onClick={() => setFmt(fmt === c ? 'all' : c)}>{t(`hall_class_${c}` as 'hall_class_regular')}</button>)}
                </div>
              )}
              {times.length === 0 ? (
                <div className="empty">{t('no_showtimes')}</div>
              ) : (
                <div className="seg" role="radiogroup" aria-labelledby="s3">
                  {shown.map((s) => {
                    const past = s.date === todayISO && s.time <= nowHM
                    const hall = halls.find((h) => h.id === s.hallId)!
                    return (
                      <button key={s.id} role="radio" aria-checked={showtimeId === s.id} disabled={past} className="opt" onClick={() => setShowtimeId(s.id)}>
                        <small>{past ? t('time_passed') : `${t(`hall_class_${hall.hallClass}` as 'hall_class_regular')} · ${formatIQD(seatPrice('standard', hall.hallClass), lang)}`}</small>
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
          )
        )}
        {similar.length > 0 && (
          <section className="similar" aria-labelledby="sim">
            <h2 id="sim" className="favh">{t('similar_films')}</h2>
            <div className="similar__row">{similar.map((m, i) => <div key={m.id} className="similar__item"><MovieCard movie={m} index={i} /></div>)}</div>
          </section>
        )}
      </div>
      <Footer />
    </PageFade>
  )
}
