import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useApp } from '../state/app'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { cinemas, halls, movies } from '../data/seed'
import { Art } from '../components/Art'
import { AGE_KEY, AgeDialog, DateStrip } from '../components/BookFlow'
import { ErrorState, Footer, Loader, PageFade } from '../components/Chrome'
import { IconPin } from '../components/Icons'
import { cinemaName } from '../lib/names'
import { formatTime, toISODate } from '../lib/format'
import type { HallClass, Showtime } from '../domain/types'

const ORDER: HallClass[] = ['regular', 'vip', 'gold', 'atmos', 'max', 'imax', 'outdoor']

export default function CinemaDetail() {
  const { id = '' } = useParams()
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const { cinemaId, setCinema, date, setDate } = useApp()
  const cinema = cinemas.find((c) => c.id === id)
  const [pending, setPending] = useState<Showtime | null>(null)
  const res = useAsync(() => api.listShowtimes({ cinemaId: id, date }), [id, date])
  const today = toISODate(new Date())
  const nowHM = new Date().toTimeString().slice(0, 5)

  const byMovie = useMemo(() => {
    const list = res.status === 'ready' ? res.data : []
    const m = new Map<string, Showtime[]>()
    for (const s of list) m.set(s.movieId, [...(m.get(s.movieId) ?? []), s])
    return [...m.entries()].map(([mid, ss]) => ({ movie: movies.find((x) => x.id === mid)!, ss: ss.sort((a, b) => a.time.localeCompare(b.time)) }))
  }, [res])

  if (!cinema)
    return (
      <PageFade>
        <div className="state"><h2 className="display">{t('not_found')}</h2><Link className="btn btn--ghost" to="/cinemas">{t('cinemas_title')}</Link></div>
      </PageFade>
    )
  const mine = cinemaId === cinema.id
  const cinemaHalls = halls.filter((h) => h.cinemaId === cinema.id)
  const book = (s: Showtime) => (sessionStorage.getItem(AGE_KEY) ? nav(`/showtime/${s.id}/seats`) : setPending(s))
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cinema.name} ${cinema.city} Iraq`)}`

  return (
    <PageFade>
      <div className="container page cdet">
        <Link to="/cinemas" className="cdet__back">← {t('cinemas_title')}</Link>
        <header className="cdet__head">
          <h1 className="display page__title">{cinemaName(cinema, lang)}</h1>
          <p className="cdet__addr"><IconPin width={18} height={18} /> {lang === 'ar' ? cinema.addressAr : cinema.address}</p>
          <div className="cdet__acts">
            <a className="btn btn--ghost" href={maps} target="_blank" rel="noopener noreferrer">{t('directions')}</a>
            <button type="button" className={`btn ${mine ? 'btn--ghost' : 'btn--red'}`} disabled={mine} onClick={() => setCinema(cinema.id)}>{mine ? t('my_cinema') : t('set_my_cinema')}</button>
          </div>
          <ul className="cdet__halls" aria-label={t('halls_title')}>
            {cinemaHalls.map((h) => <li key={h.id}><i className={`hbadge hbadge--${h.hallClass}`}>{t(`hall_class_${h.hallClass}`)}</i></li>)}
          </ul>
        </header>

        <h2 className="cdet__h2">{t('schedule_title')}</h2>
        <DateStrip value={date} onChange={setDate} label={t('select_another_date')} />
        {res.status === 'loading' && <Loader />}
        {res.status === 'error' && <ErrorState onRetry={res.reload} />}
        {res.status === 'ready' && byMovie.length === 0 && <p className="empty">{t('no_shows_today')}</p>}
        <ul className="cdet__movies">
          {byMovie.map(({ movie, ss }) => {
            const groups = ORDER.map((k) => [k, ss.filter((s) => halls.find((h) => h.id === s.hallId)!.hallClass === k)] as const).filter(([, l]) => l.length)
            const title = lang === 'ar' ? movie.arabicTitle : movie.title
            return (
              <li key={movie.id} className="cdet__movie">
                <Link to={`/movie/${movie.id}`} className="cdet__poster" aria-label={title}><Art movie={movie} variant="poster" /></Link>
                <div className="cdet__info">
                  <h3><Link to={`/movie/${movie.id}`}>{title}</Link></h3>
                  {groups.map(([cls, list]) => (
                    <div key={cls} className="hgroup">
                      <span className={`hbadge hbadge--${cls}`}>{t(`hall_class_${cls}`)}</span>
                      <div className="timegrid">
                        {list.map((s) => (
                          <button key={s.id} className="timechip" disabled={date === today && s.time < nowHM} onClick={() => book(s)}>
                            <b className="num">{formatTime(s.time, lang)}</b>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
      <AgeDialog
        open={!!pending}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          sessionStorage.setItem(AGE_KEY, '1')
          if (pending) nav(`/showtime/${pending.id}/seats`)
          setPending(null)
        }}
      />
      <Footer />
    </PageFade>
  )
}
