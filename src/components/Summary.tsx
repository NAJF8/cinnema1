import { AnimatePresence, motion } from 'framer-motion'
import type { Cinema, Hall, Movie, Seat, Showtime } from '../domain/types'
import { cinemaName } from '../lib/names'
import { useI18n } from '../i18n'
import { formatDate, formatIQD, formatTime } from '../lib/format'
import { Art } from './Art'
import { IconX } from './Icons'
import { useSeatKind } from './SeatMap2D'

export interface SummaryData {
  movie: Movie
  cinema: Cinema
  hall: Hall
  showtime: Showtime
  seats: Seat[] // selected, sorted
}

export function sortSeats(seats: Seat[]) {
  return [...seats].sort((a, b) => a.rowIndex - b.rowIndex || a.number - b.number)
}

export function SummaryBody({ data, onRemove, compact }: { data: SummaryData; onRemove?: (id: string) => void; compact?: boolean }) {
  const { t, lang } = useI18n()
  const kind = useSeatKind()
  const { movie, cinema, hall, showtime, seats } = data
  return (
    <div className="sum__scroll">
      <div className="sum__movie">
        <div className="sum__thumb"><Art movie={movie} variant="poster" /></div>
        <div>
          <h2>{lang === 'ar' ? movie.arabicTitle : movie.title}</h2>
          <p>{lang === 'ar' ? movie.title : movie.arabicTitle}</p>
        </div>
      </div>
      <dl className="dl">
        <div><dt>{t('cinema')}</dt><dd>{cinemaName(cinema, lang)}</dd></div>
        <div><dt>{t('hall')}</dt><dd>{lang === 'ar' ? hall.nameAr : hall.name} <span className={`hbadge hbadge--${hall.hallClass}`}>{t(`hall_class_${hall.hallClass}`)}</span></dd></div>
        <div><dt>{t('date')}</dt><dd className="num">{formatDate(showtime.date, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
        <div><dt>{t('showtime')}</dt><dd className="num">{formatTime(showtime.time, lang)}</dd></div>
      </dl>
      <div>
        <p className="eyebrow" style={{ marginBottom: 10 }}>{t('seats')}</p>
        <ul className="sum__seats" aria-live="polite">
          <AnimatePresence initial={false}>
            {seats.length === 0 && <li key="empty" className="sum__empty">{t('pick_seat_first')}</li>}
            {seats.map((s) => (
              <motion.li
                key={s.id}
                layout={!compact}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className={`seatchip ${s.type === 'premium' ? 'seatchip--premium' : ''}`}
              >
                <span>{s.id}</span>
                <small>{kind(s.type).split(' (')[0]} · {formatIQD(s.price, lang)}</small>
                {onRemove && (
                  <button type="button" aria-label={`${t('remove')} ${s.id}`} onClick={() => onRemove(s.id)}>
                    <IconX width={16} height={16} />
                  </button>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  )
}

export function TotalRow({ seats }: { seats: Seat[] }) {
  const { t, lang } = useI18n()
  const total = seats.reduce((n, s) => n + s.price, 0)
  return (
    <div className="total">
      <span>{t('seats_selected_n', seats.length)}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.strong key={total} className="num" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
          {formatIQD(total, lang)}
        </motion.strong>
      </AnimatePresence>
    </div>
  )
}
