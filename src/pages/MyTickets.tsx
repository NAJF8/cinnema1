import { Link } from 'react-router-dom'
import { api } from '../api/repository'
import { movies, halls } from '../data/seed'
import { useAsync } from '../lib/useAsync'
import { useI18n } from '../i18n'
import { Art } from '../components/Art'
import { ErrorState, Footer, Loader, PageFade } from '../components/Chrome'
import { formatDate, formatTime } from '../lib/format'

export default function MyTickets() {
  const { t, lang } = useI18n()
  const res = useAsync(async () => {
    const list = await api.listBookings()
    return Promise.all(list.map(async (b) => ({ b, st: await api.getShowtime(b.showtimeId) })))
  }, [])
  if (res.status === 'loading') return <Loader />
  if (res.status === 'error') return <ErrorState onRetry={res.reload} />
  const rows = res.data.filter((r) => r.st)
  return (
    <PageFade>
      <div className="container page" style={{ display: 'grid', justifyItems: 'center', gap: 24, textAlign: 'center' }}>
        <h1 className="display page__title">{t('my_tickets')}</h1>
        {rows.length === 0 ? (
          <div className="empty" style={{ width: 'min(100%, 520px)' }}>
            <h2 className="display" style={{ fontSize: 30, color: 'var(--paper)' }}>{t('no_tickets')}</h2>
            <p style={{ margin: '8px 0 20px' }}>{t('no_tickets_d')}</p>
            <Link className="btn btn--primary" to="/movies">{t('browse_movies')}</Link>
          </div>
        ) : (
          <ul className="tklist" style={{ textAlign: 'start' }}>
            {rows.map(({ b, st }) => {
              const m = movies.find((x) => x.id === st!.movieId)!
              const h = halls.find((x) => x.id === st!.hallId)!
              return (
                <li key={b.id}>
                  <Link to={`/ticket/${b.id}`} className="tkrow">
                    <div className="t"><Art movie={m} variant="poster" /></div>
                    <div>
                      <b>{lang === 'ar' ? m.arabicTitle : m.title}</b>
                      <span className={`hbadge hbadge--${h.hallClass}`} style={{ marginBottom: 4 }}>{t(`hall_class_${h.hallClass}`)}</span>
                      <small className="num">{formatDate(st!.date, lang)} · {formatTime(st!.time, lang)} · {lang === 'ar' ? h.nameAr : h.name}</small>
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
