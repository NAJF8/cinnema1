import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/repository'
import { movies, halls, cinemas } from '../data/seed'
import { useAsync } from '../lib/useAsync'
import { useI18n } from '../i18n'
import { Art } from '../components/Art'
import { ErrorState, Footer, Loader, PageFade } from '../components/Chrome'
import { formatDate, formatIQD, formatTime } from '../lib/format'
import { cinemaName } from '../lib/names'
import { showStart } from '../state/notify'

type Tab = 'up' | 'past'

export default function MyTickets() {
  const { t, lang } = useI18n()
  const [tab, setTab] = useState<Tab>('up')
  const res = useAsync(async () => {
    const list = await api.listBookings()
    return Promise.all(list.map(async (b) => ({ b, st: await api.getShowtime(b.showtimeId) })))
  }, [])
  const { up, past } = useMemo(() => {
    const now = Date.now()
    const rows = (res.status === 'ready' ? res.data : []).filter((r) => r.st && r.b.status === 'confirmed').map((r) => ({ ...r, start: showStart(r.st!.date, r.st!.time) }))
    return { up: rows.filter((r) => r.start + 30 * 60000 > now).sort((a, b) => a.start - b.start), past: rows.filter((r) => r.start + 30 * 60000 <= now).sort((a, b) => b.start - a.start) }
  }, [res])
  if (res.status === 'loading') return <Loader />
  if (res.status === 'error') return <ErrorState onRetry={res.reload} />
  const list = tab === 'up' ? up : past
  const countdown = (start: number) => {
    const min = Math.round((start - Date.now()) / 60000)
    if (min <= 0) return t('tk_started')
    if (min < 60) return t('tk_in_min', min)
    if (min < 24 * 60) return t('tk_in_hours', Math.round(min / 60))
    return t('tk_in_days', Math.round(min / 1440))
  }
  return (
    <PageFade>
      <div className="container page" style={{ display: 'grid', justifyItems: 'center', gap: 20, textAlign: 'center' }}>
        <h1 className="display page__title">{t('my_tickets')}</h1>
        <div className="tktabs" role="tablist" aria-label={t('my_tickets')}>
          <button role="tab" aria-selected={tab === 'up'} onClick={() => setTab('up')}>{t('tk_upcoming')} <b className="num">{up.length}</b></button>
          <button role="tab" aria-selected={tab === 'past'} onClick={() => setTab('past')}>{t('tk_past')} <b className="num">{past.length}</b></button>
        </div>
        {list.length === 0 ? (
          <div className="empty" style={{ width: 'min(100%, 520px)' }}>
            <h2 className="display" style={{ fontSize: 30, color: 'var(--paper)' }}>{up.length + past.length === 0 ? t('no_tickets') : tab === 'up' ? t('tk_empty_up') : t('tk_empty_past')}</h2>
            {up.length + past.length === 0 && <p style={{ margin: '8px 0 20px' }}>{t('no_tickets_d')}</p>}
            <Link className="btn btn--primary" to="/" style={{ marginTop: 12 }}>{t('browse_movies')}</Link>
          </div>
        ) : (
          <ul className="tklist" style={{ textAlign: 'start' }} role="tabpanel">
            {list.map(({ b, st, start }, i) => {
              const m = movies.find((x) => x.id === st!.movieId)!
              const h = halls.find((x) => x.id === st!.hallId)!
              const c = cinemas.find((x) => x.id === st!.cinemaId)
              const next = tab === 'up' && i === 0
              return (
                <li key={b.id}>
                  <Link to={`/ticket/${b.id}`} className={`tkrow ${next ? 'tkrow--next' : ''} ${tab === 'past' ? 'tkrow--past' : ''}`}>
                    <div className="t"><Art movie={m} variant="poster" /></div>
                    <div>
                      {tab === 'up' && <em className="tkrow__when">{next ? `${t('tk_next')} · ` : ''}{countdown(start)}</em>}
                      <b>{lang === 'ar' ? m.arabicTitle : m.title}</b>
                      <span className={`hbadge hbadge--${h.hallClass}`} style={{ marginBottom: 4 }}>{t(`hall_class_${h.hallClass}`)}</span>
                      <small className="num">{formatDate(st!.date, lang)} · {formatTime(st!.time, lang)}</small>
                      {c && <small>{cinemaName(c, lang)} · {lang === 'ar' ? h.nameAr : h.name}</small>}
                      <small className="num">{formatIQD(b.total, lang)}</small>
                    </div>
                    <span className="chip num">{b.seats.map((s) => s.id).join(', ')}{b.extras?.length ? ` + ${t('food')}` : ''}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <Footer />
    </PageFade>
  )
}
