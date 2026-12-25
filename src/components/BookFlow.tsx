import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BottomSheet, Dialog } from './BottomSheet'
import { Art } from './Art'
import { useI18n } from '../i18n'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { useApp, nextDays } from '../state/app'
import { cinemas, halls } from '../data/seed'
import { cinemaName } from '../lib/names'
import { formatDate, formatTime, toISODate } from '../lib/format'
import type { HallClass, Movie, Showtime } from '../domain/types'

const ORDER: HallClass[] = ['regular', 'vip', 'gold', 'atmos', 'max', 'imax', 'outdoor']
const AGE_KEY = 'cinema-iraq.age13'

export function dayParts(iso: string, lang: 'ar' | 'en') {
  const d = new Date(iso + 'T00:00:00')
  return { dm: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, wd: new Intl.DateTimeFormat(lang === 'ar' ? 'ar-IQ-u-nu-latn' : 'en', { weekday: 'short' }).format(d) }
}

export function DateStrip({ value, onChange, label }: { value: string; onChange: (d: string) => void; label: string }) {
  const { lang } = useI18n()
  return (
    <div className="datestrip" role="radiogroup" aria-label={label}>
      {nextDays(7).map((d) => {
        const p = dayParts(d, lang)
        return (
          <button key={d} role="radio" aria-checked={value === d} className="datechip" onClick={() => onChange(d)}>
            <b className="num">{p.dm}</b>
            <small>{p.wd}</small>
          </button>
        )
      })}
    </div>
  )
}

/** Age gate (once per session) → showtimes sheet grouped by hall class → "are you sure" → seat picker. */
export function useBookFlow() {
  const [pending, setPending] = useState<Movie | null>(null)
  const [movie, setMovie] = useState<Movie | null>(null)
  const [askAge, setAskAge] = useState(false)
  const open = (m: Movie) => {
    if (sessionStorage.getItem(AGE_KEY)) setMovie(m)
    else {
      setPending(m)
      setAskAge(true)
    }
  }
  const node = (
    <>
      <AgeDialog
        open={askAge}
        onCancel={() => setAskAge(false)}
        onConfirm={() => {
          sessionStorage.setItem(AGE_KEY, '1')
          setAskAge(false)
          setMovie(pending)
        }}
      />
      <ShowtimesSheet movie={movie} onClose={() => setMovie(null)} />
    </>
  )
  return { open, node }
}

function AgeDialog({ open, onCancel, onConfirm }: { open: boolean; onCancel: () => void; onConfirm: () => void }) {
  const { t } = useI18n()
  return (
    <Dialog open={open} title={t('age_title')} onClose={onCancel} actions={<><button className="dlg-btn" onClick={onCancel}>{t('cancel')}</button><button className="dlg-btn dlg-btn--fill" onClick={onConfirm}>{t('confirm')}</button></>}>
      {t('age_body')}
    </Dialog>
  )
}

function ShowtimesSheet({ movie, onClose }: { movie: Movie | null; onClose: () => void }) {
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const { cinemaId, date, setDate } = useApp()
  const [picked, setPicked] = useState<Showtime | null>(null)
  const [sure, setSure] = useState(false)
  const res = useAsync(() => (movie ? api.listShowtimes({ movieId: movie.id, cinemaId, date }) : Promise.resolve([] as Showtime[])), [movie?.id, cinemaId, date])
  useEffect(() => setPicked(null), [movie?.id, cinemaId, date])
  const cinema = cinemas.find((c) => c.id === cinemaId)!
  const today = toISODate(new Date())
  const nowHM = new Date().toTimeString().slice(0, 5)

  const groups = useMemo(() => {
    const list = res.status === 'ready' ? res.data : []
    const m = new Map<HallClass, Showtime[]>()
    for (const s of list) {
      const hc = halls.find((h) => h.id === s.hallId)!.hallClass
      m.set(hc, [...(m.get(hc) ?? []), s])
    }
    return ORDER.filter((k) => m.has(k)).map((k) => [k, m.get(k)!.sort((a, b) => a.time.localeCompare(b.time))] as const)
  }, [res])

  const title = movie ? (lang === 'ar' ? movie.arabicTitle : movie.title) : ''
  const go = () => picked && nav(`/showtime/${picked.id}/seats`)
  return (
    <>
      <BottomSheet
        open={!!movie}
        onClose={onClose}
        label={title}
        footer={<button className="btn btn--red btn--block" disabled={!picked} onClick={() => setSure(true)}>{t('choose_your_seats')}</button>}
      >
        {movie && (
          <Link to={`/movie/${movie.id}`} className="sheetmovie" onClick={onClose}>
            <span className="sheetmovie__art"><Art movie={movie} variant="poster" /></span>
            <span><b>{title}</b><small>{cinemaName(cinema, lang)}</small></span>
          </Link>
        )}
        <p className="sheet__sub">{formatDate(date, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h3 className="sheet__label">{t('select_another_date')}</h3>
        <DateStrip value={date} onChange={setDate} label={t('select_another_date')} />
        {res.status === 'loading' && <div className="skeleton" style={{ height: 120, marginTop: 16 }} />}
        {res.status === 'ready' && groups.length === 0 && <p className="empty">{t('no_shows_today')}</p>}
        {groups.map(([cls, list]) => (
          <section key={cls} className="hgroup">
            <span className={`hbadge hbadge--${cls}`}>{t(`hall_class_${cls}`)}</span>
            <div className="timegrid">
              {list.map((s) => {
                const past = date === today && s.time < nowHM
                return (
                  <button key={s.id} className="timechip" disabled={past} aria-pressed={picked?.id === s.id} onClick={() => setPicked(s)}>
                    <b className="num">{formatTime(s.time, lang)}</b>
                    <small>{t(`hall_class_${cls}`)}</small>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </BottomSheet>
      <Dialog
        open={sure && !!picked && !!movie}
        onClose={() => setSure(false)}
        actions={<><button className="dlg-btn dlg-btn--pill" onClick={go}>{t('yes_continue')}</button><button className="dlg-btn dlg-btn--link" onClick={() => setSure(false)}>{t('go_back')}</button></>}
      >
        {picked && movie ? t('sure_book', title, cinemaName(cinema, lang), formatDate(picked.date, lang, { day: 'numeric', month: 'long', year: 'numeric' }), formatTime(picked.time, lang)) : ''}
      </Dialog>
    </>
  )
}
