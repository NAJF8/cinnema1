import { extraById } from '../data/extras'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import QRCode from 'qrcode'
import { api } from '../api/repository'
import { movies, cinemas, halls } from '../data/seed'
import { useAsync } from '../lib/useAsync'
import { cinemaName } from '../lib/names'
import { useI18n } from '../i18n'
import { Art } from '../components/Art'
import { ErrorState, Loader, PageFade } from '../components/Chrome'
import { IconBell, IconCalendar, IconCheck, IconShare } from '../components/Icons'
import { LEADS, useNotify, showStart } from '../state/notify'
import { downloadIcs } from '../lib/ics'
import { formatDate, formatIQD, formatTime } from '../lib/format'
import { normPhone, pointsFor, useProfile } from '../state/profile'
import { makeTicketImage } from '../lib/ticketImage'
import type { Booking, Showtime } from '../domain/types'

const ease = [0.16, 1, 0.3, 1] as const

export default function TicketPage() {
  const { id = '' } = useParams()
  const { state } = useLocation() as { state: { fresh?: boolean } | null }
  const { t } = useI18n()
  const res = useAsync(async () => {
    const booking = await api.getBooking(id)
    if (!booking) return null
    const showtime = await api.getShowtime(booking.showtimeId)
    return showtime ? { booking, showtime } : null
  }, [id])
  if (res.status === 'loading') return <Loader />
  if (res.status === 'error') return <ErrorState onRetry={res.reload} />
  if (!res.data)
    return (
      <PageFade>
        <div className="state"><h2 className="display">{t('not_found')}</h2><Link className="btn btn--ghost" to="/">{t('home')}</Link></div>
      </PageFade>
    )
  return <TicketView booking={res.data.booking} showtime={res.data.showtime} fresh={!!state?.fresh} />
}

export function TicketView({ booking, showtime, fresh }: { booking: Booking; showtime: Showtime; fresh: boolean }) {
  const { t, lang } = useI18n()
  const prof = useProfile((s) => s.profile)
  const reduce = useReducedMotion()
  const movie = movies.find((m) => m.id === showtime.movieId)!
  const cinema = cinemas.find((c) => c.id === showtime.cinemaId)!
  const hall = halls.find((h) => h.id === showtime.hallId)!
  const [qr, setQr] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const [shareMsg, setShareMsg] = useState<string | null>(null)
  const shareTicket = async () => {
    if (!qr || sharing) return
    setSharing(true)
    setShareMsg(null)
    try {
      const blob = await makeTicketImage({
        booking, showtime, movie, cinema, hall, lang, qrDataUrl: qr,
        posterSvg: document.querySelector<SVGElement>('.ticket__poster .t svg'),
        logoUrl: `${import.meta.env.BASE_URL}brand/logo.png`,
        labels: { date: t('date'), time: t('showtime'), hall: t('hall'), seats: t('seats'), total: t('total'), bookingId: t('booking_id'), demo: t('demo_ticket'), note: t('qr_note') },
      })
      const file = new File([blob], `ticket-${booking.id}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${t('brand')} — ${booking.id}` })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 4000)
        setShareMsg(t('ticket_saved'))
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setShareMsg(t('error_generic'))
    } finally {
      setSharing(false)
    }
  }
  useEffect(() => {
    // Demo payload only: not a real validated ticket.
    QRCode.toDataURL(`CINEMA-IRAQ-DEMO|${booking.id}|${showtime.id}|${booking.seats.map((s) => s.id).join(',')}${booking.extras?.length ? '|F:' + booking.extras.map((x) => `${x.id}*${x.qty}`).join(',') : ''}`, { margin: 0, width: 320, errorCorrectionLevel: 'M', color: { dark: '#0a0909', light: '#ffffff' } }).then(setQr)
  }, [booking, showtime])

  const item = (i: number) => ({
    initial: reduce ? false : { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: (fresh ? 1.0 : 0.35) + i * 0.07, duration: 0.6, ease },
  })

  return (
    <PageFade className="ticketpage">
      <div className="ticketpage__bg" aria-hidden><div className="blurbg"><Art movie={movie} variant="poster" /></div></div>
      <motion.div className="tkhead" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.7, ease }}>
        <span className="chip" style={{ justifySelf: 'center', color: 'var(--ok)', borderColor: 'rgba(123,184,146,.4)' }}><IconCheck width={16} height={16} /> {t('demo_ticket')}</span>
        <h1 className="display">{t('ticket_title')}</h1>
        {prof && normPhone(booking.phone) === prof.phone && <span className="ticket__pts">{t('earned_points', pointsFor(booking))}</span>}
      </motion.div>

      <motion.article
        className="ticket"
        aria-label={`${t('ticket_title')} ${booking.id}`}
        initial={reduce ? false : { y: '70vh', opacity: 0, rotateX: 12 }}
        animate={{ y: 0, opacity: 1, rotateX: 0 }}
        transition={{ duration: fresh ? 1.25 : 0.7, delay: fresh ? 0.25 : 0, ease }}
        style={{ transformPerspective: 1200 }}
      >
        <div className="ticket__top">
          <div className="ticket__brand"><span style={{ background: 'none', color: 'inherit', padding: 0, fontSize: 14, letterSpacing: 0 }}>{cinemaName(cinema, lang)}</span><span>DEMO</span></div>
          <motion.div className="ticket__poster" {...item(0)}>
            <div className="t"><Art movie={movie} variant="poster" /></div>
            <div>
              <h2 className="ticket__title">{lang === 'ar' ? movie.arabicTitle : movie.title}</h2>
              <p className="ticket__alt">{lang === 'ar' ? movie.title : movie.arabicTitle}</p>
            </div>
          </motion.div>
          <motion.dl {...item(1)}>
            <div><dt>{t('date')}</dt><dd className="num">{formatDate(showtime.date, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
            <div><dt>{t('showtime')}</dt><dd className="num">{formatTime(showtime.time, lang)}</dd></div>
            <div><dt>{t('hall')}</dt><dd>{lang === 'ar' ? hall.nameAr : hall.name} <span className={`hbadge hbadge--${hall.hallClass}`}>{t(`hall_class_${hall.hallClass}`)}</span></dd></div>
            <div><dt>{t('seats')}</dt><dd className="big num">{booking.seats.map((s) => s.id).join(', ')}</dd></div>
            {booking.extras && booking.extras.length > 0 && <div><dt>{t('food')}</dt><dd className="num">{booking.extras.map((x) => { const e = extraById(x.id); return `${x.qty}× ${e ? (lang === 'ar' ? e.ar : e.en) : x.id}` }).join(' · ')}</dd></div>}
            {booking.discount ? <div><dt>{t('voucher_discount')}</dt><dd className="num">−{formatIQD(booking.discount, lang)}</dd></div> : null}
            <div><dt>{t('total')}</dt><dd className="num">{formatIQD(booking.total, lang)}</dd></div>
          </motion.dl>
        </div>
        <div className="ticket__bot">
          <motion.div className="ticket__qr" {...item(3)}>
            {qr ? <img src={qr} alt={`QR ${booking.id}`} /> : <div className="skeleton" style={{ width: '100%', height: '100%' }} />}
          </motion.div>
          <motion.div style={{ textAlign: 'center' }} {...item(4)}>
            <p className="eyebrow" style={{ color: '#7a7168' }}>{t('booking_id')}</p>
            <p className="ticket__id num">{booking.id}</p>
            <p className="ticket__note">{t('qr_note')}</p>
          </motion.div>
        </div>
      </motion.article>

      <motion.div className="tkactions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: fresh ? 1.6 : 0.6 }}>
        <button className="btn btn--red" onClick={shareTicket} disabled={!qr || sharing}>
          <IconShare width={20} height={20} /> {sharing ? t('loading') : t('share_ticket')}
        </button>
        <Link to="/" className="btn btn--primary">{t('home')}</Link>
        <Link to="/tickets" className="btn btn--ghost">{t('my_tickets')}</Link>
      </motion.div>
      <ReminderCard booking={booking} showtime={showtime} />
      <p className="sr-only" role="status" aria-live="polite">{shareMsg}</p>
      {shareMsg && <p style={{ color: 'var(--paper-dim)', fontSize: 14 }}>{shareMsg}</p>}
    </PageFade>
  )
}

function ReminderCard({ booking, showtime }: { booking: Booking; showtime: Showtime }) {
  const { t, lang } = useI18n()
  const movie = movies.find((m) => m.id === showtime.movieId)!
  const cinema = cinemas.find((c) => c.id === showtime.cinemaId)!
  const lead = useNotify((s) => s.reminders[booking.id]?.lead ?? 0)
  const setLead = useNotify((s) => s.setLead)
  const startAt = showStart(showtime.date, showtime.time)
  const over = startAt <= Date.now()
  const seats = booking.seats.map((s) => s.id).join(', ')
  const snap = { bookingId: booking.id, movieId: movie.id, cinemaId: cinema.id, date: showtime.date, time: showtime.time, seats }
  const [perm, setPerm] = useState<NotificationPermission | 'none'>(typeof Notification === 'undefined' ? 'none' : Notification.permission)
  const allow = async () => {
    try {
      setPerm(await Notification.requestPermission())
    } catch {
      setPerm('denied')
    }
  }
  const title = lang === 'ar' ? movie.arabicTitle : movie.title
  const calendar = () =>
    downloadIcs({
      uid: booking.id,
      title,
      location: cinemaName(cinema, lang),
      description: t('cal_desc', seats, booking.id),
      startAt,
      durationMin: movie.durationMin,
      alarmMin: lead || 60,
    })
  if (over) return null
  return (
    <section className="remind" aria-labelledby="remind-h">
      <h2 id="remind-h"><IconBell width={18} height={18} /> {t('remind_title')}</h2>
      <p className="remind__hint" id="remind-hint">{t('remind_hint')}</p>
      <div className="remind__chips" role="radiogroup" aria-labelledby="remind-hint">
        <button type="button" role="radio" aria-checked={lead === 0} onClick={() => setLead(snap, 0)}>{t('remind_off')}</button>
        {LEADS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={lead === m} onClick={() => setLead(snap, m)}>{t(`chip_${m}` as 'chip_30')}</button>
        ))}
      </div>
      <div className="remind__acts">
        <button type="button" className="btn btn--ghost" onClick={calendar}><IconCalendar width={18} height={18} /> {t('add_calendar')}</button>
        {perm === 'default' && <button type="button" className="btn btn--ghost" onClick={allow}><IconBell width={18} height={18} /> {t('remind_allow')}</button>}
      </div>
      {perm === 'granted' && <p className="remind__note"><IconCheck width={14} height={14} /> {t('remind_enabled')}</p>}
      {perm === 'denied' && <p className="remind__note">{t('remind_blocked')}</p>}
      <p className="remind__note">{t('remind_site_open')}</p>
    </section>
  )
}
