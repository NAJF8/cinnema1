import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useApp } from '../state/app'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { cinemas, halls } from '../data/seed'
import { PageFade, Footer } from '../components/Chrome'
import { IconPin, IconSearch } from '../components/Icons'
import { fold } from '../lib/search'
import { formatTime, toISODate } from '../lib/format'

export default function Cinemas() {
  const { t, lang } = useI18n()
  const { cinemaId } = useApp()
  const [q, setQ] = useState('')
  const today = toISODate(new Date())
  const shows = useAsync(() => api.listShowtimes({ date: today }), [today])
  const stats = useMemo(() => {
    const nowHM = new Date().toTimeString().slice(0, 5)
    const m = new Map<string, { films: Set<string>; next?: string }>()
    if (shows.status === 'ready') {
      for (const s of shows.data) {
        const e = m.get(s.cinemaId) ?? { films: new Set<string>() }
        e.films.add(s.movieId)
        if (s.time >= nowHM && (!e.next || s.time < e.next)) e.next = s.time
        m.set(s.cinemaId, e)
      }
    }
    return m
  }, [shows])
  const list = cinemas.filter((c) => !q.trim() || fold(`${c.name} ${c.nameAr} ${c.city} ${c.cityAr}`).includes(fold(q)))
  return (
    <PageFade>
      <div className="container page">
        <h1 className="display page__title">{t('cinemas_title')}</h1>
        <form role="search" className="bsearch__box cinsearch" onSubmit={(e) => e.preventDefault()}>
          <IconSearch width={20} height={20} aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('cin_search_ph')} aria-label={t('cin_search_ph')} autoComplete="off" />
        </form>
        {list.length === 0 && <p className="empty">{t('cin_no_results')}</p>}
        <ul className="cinlist">
          {list.map((c) => {
            const classes = [...new Set(halls.filter((h) => h.cinemaId === c.id).map((h) => h.hallClass))]
            const st = stats.get(c.id)
            return (
              <li key={c.id}>
                <Link to={`/cinemas/${c.id}`} className={`cincard ${cinemaId === c.id ? 'is-on' : ''}`}>
                  <IconPin width={20} height={20} />
                  <span>
                    <b>{lang === 'ar' ? c.nameAr : c.name} {cinemaId === c.id && <em className="cincard__mine">{t('my_cinema')}</em>}</b>
                    <small>{lang === 'ar' ? c.cityAr : c.city}</small>
                    {shows.status === 'ready' && (
                      <small className="num cincard__today">{st ? `${t('cin_films_today', st.films.size)}${st.next ? ` · ${t('cin_next')} ${formatTime(st.next, lang)}` : ` · ${t('cin_done_today')}`}` : t('cin_none_today')}</small>
                    )}
                    <span className="cincard__tags">{classes.map((k) => <i key={k} className={`hbadge hbadge--${k}`}>{t(`hall_class_${k}`)}</i>)}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
      <Footer />
    </PageFade>
  )
}
