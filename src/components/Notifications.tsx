import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n, type Key } from '../i18n'
import { BottomSheet } from './BottomSheet'
import { IconBell } from './Icons'
import { cinemas, movies } from '../data/seed'
import { cinemaName } from '../lib/names'
import { formatDate, formatTime } from '../lib/format'
import { useNotify, type NotifItem } from '../state/notify'
import type { Lang } from '../lib/format'

export const leadKey = (m: number): Key => (m >= 1440 ? 'remind_1440' : m >= 180 ? 'remind_180' : m >= 60 ? 'remind_60' : 'remind_30')

export function notifText(i: NotifItem, t: ReturnType<typeof useI18n>['t'], lang: Lang) {
  const m = movies.find((x) => x.id === i.movieId)
  const c = cinemas.find((x) => x.id === i.cinemaId)
  const title = m ? (lang === 'ar' ? m.arabicTitle : m.title) : ''
  const when = `${formatDate(i.date, lang)} · ${formatTime(i.time, lang)}`
  const where = c ? cinemaName(c, lang) : ''
  return i.kind === 'booked'
    ? { head: t('notif_booked'), body: `${title} · ${when} · ${i.seats}` }
    : { head: t('notif_reminder', t(leadKey(i.lead ?? 60))), body: `${title} · ${where} · ${i.seats}` }
}

/** Fires due reminders while the site is open and mirrors them to system notifications when allowed. */
export function ReminderWatcher() {
  const { t, lang } = useI18n()
  const tick = useNotify((s) => s.tick)
  useEffect(() => {
    const run = () => {
      for (const it of tick()) {
        if (typeof Notification === 'undefined' || Notification.permission !== 'granted') continue
        const x = notifText(it, t, lang)
        try {
          new Notification(x.head, { body: x.body, tag: `cinema-${it.bookingId}`, icon: `${import.meta.env.BASE_URL}favicon.svg` })
        } catch {
          /* some mobile browsers only allow service-worker notifications */
        }
      }
    }
    run()
    const id = window.setInterval(run, 20000)
    const vis = () => document.visibilityState === 'visible' && run()
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [tick, t, lang])
  return null
}

export function BellButton() {
  const { t, lang } = useI18n()
  const items = useNotify((s) => s.items)
  const markAllRead = useNotify((s) => s.markAllRead)
  const clear = useNotify((s) => s.clear)
  const [open, setOpen] = useState(false)
  const unread = items.filter((i) => !i.read).length
  const close = useCallback(() => {
    setOpen(false)
    markAllRead()
  }, [markAllRead])
  return (
    <>
      <button type="button" className="bell" onClick={() => setOpen(true)} aria-label={unread ? t('notif_title_n', unread) : t('notif_title')} aria-haspopup="dialog">
        <IconBell width={20} height={20} />
        {unread > 0 && <b className="bell__n num" aria-hidden>{unread > 9 ? '9+' : unread}</b>}
      </button>
      <BottomSheet open={open} onClose={close} label={t('notif_title')}>
        <div className="notif">
          <div className="notif__head">
            <h2 className="display">{t('notif_title')}</h2>
            {items.length > 0 && <button type="button" className="btn btn--ghost notif__clear" onClick={clear}>{t('notif_clear')}</button>}
          </div>
          {items.length === 0 ? (
            <p className="notif__empty">{t('notif_empty')}</p>
          ) : (
            <ul className="notif__list">
              {items.map((i) => {
                const x = notifText(i, t, lang)
                return (
                  <li key={i.id} className={i.read ? '' : 'is-new'}>
                    <Link to={`/ticket/${i.bookingId}`} onClick={() => { setOpen(false); markAllRead() }}>
                      <b>{x.head}</b>
                      <span>{x.body}</span>
                      <small className="num">{new Date(i.at).toLocaleString(lang === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</small>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </BottomSheet>
    </>
  )
}
