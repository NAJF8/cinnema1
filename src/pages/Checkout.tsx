import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { api, SeatConflictError } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { useI18n, type Key } from '../i18n'
import { useBooking } from '../state/booking'
import type { PaymentMethod } from '../domain/types'
import { normPhone, pointsFor, useProfile } from '../state/profile'
import { useSeatKind } from '../components/SeatMap2D'
import { useNotify } from '../state/notify'
import { useVouchers, vouchersOf } from '../state/vouchers'
import { basketLines, basketTotal, useBasket } from '../state/basket'
import { EXTRAS } from '../data/extras'
import { IconMinus, IconPlus, IconX } from '../components/Icons'
import { sortSeats } from '../components/Summary'
import { Art } from '../components/Art'
import { formatDate, formatIQD, formatTime } from '../lib/format'
import { ErrorState, Loader, PageFade } from '../components/Chrome'
import { IconArrow, IconCard, IconCash, IconInfo, IconWallet } from '../components/Icons'

const METHODS: { id: PaymentMethod; icon: typeof IconCash; label: Key; desc: Key }[] = [
  { id: 'cash', icon: IconCash, label: 'pay_cash', desc: 'pay_cash_d' },
  { id: 'card', icon: IconCard, label: 'pay_card', desc: 'pay_card_d' },
  { id: 'zaincash', icon: IconWallet, label: 'pay_zaincash', desc: 'pay_zaincash_d' },
  { id: 'asiapay', icon: IconWallet, label: 'pay_asiapay', desc: 'pay_asiapay_d' },
]

export default function Checkout() {
  const { showtimeId, seatIds, holdUntil, clear, remove } = useBooking()
  const { t } = useI18n()
  const res = useAsync(() => (showtimeId ? api.getSeatMap(showtimeId) : Promise.resolve(null)), [showtimeId])

  if (!showtimeId || seatIds.length === 0) {
    return (
      <PageFade>
        <div className="state">
          <h2 className="display">{t('empty_checkout')}</h2>
          <Link to="/movies" className="btn btn--ghost">{t('browse_movies')}</Link>
        </div>
      </PageFade>
    )
  }
  if (res.status === 'loading') return <Loader />
  if (res.status === 'error' || !res.data) return <ErrorState onRetry={res.reload} />
  return <CheckoutForm data={res.data} showtimeId={showtimeId} seatIds={seatIds} holdUntil={holdUntil} onDone={clear} onRemove={remove} />
}

function CheckoutForm({ data, showtimeId, seatIds, holdUntil, onDone, onRemove }: { data: NonNullable<Awaited<ReturnType<typeof api.getSeatMap>>>; showtimeId: string; seatIds: string[]; holdUntil: number | null; onDone: () => void; onRemove: (id: string) => void }) {
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const kind = useSeatKind()
  const prof = useProfile((s) => s.profile)
  const [name, setName] = useState(prof?.name ?? '')
  const [phone, setPhone] = useState(prof?.phone ?? '')
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [errors, setErrors] = useState<{ name?: boolean; phone?: boolean }>({})
  const [busy, setBusy] = useState(false)
  const [conflict, setConflict] = useState<string | null>(null)
  const allVouchers = useVouchers((x) => x.vouchers)
  const [useIds, setUseIds] = useState<string[]>([])
  const qty = useBasket((x) => x.qty)
  const addFood = useBasket((x) => x.add)
  const clearFood = useBasket((x) => x.clear)
  const [foodOpen, setFoodOpen] = useState(() => basketTotal(useBasket.getState().qty) > 0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const seats = useMemo(() => sortSeats(seatIds.map((id) => data.seats.find((s) => s.id === id)!).filter(Boolean)), [seatIds, data.seats])
  const remaining = holdUntil ? Math.max(0, holdUntil - now) : 0
  const expired = !!holdUntil && remaining === 0
  const mm = String(Math.floor(remaining / 60000)).padStart(1, '0')
  const ss = String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const eName = name.trim().length < 2
    const ePhone = !/^(\+?964|0)?7\d{9}$/.test(phone.replace(/[\s-]/g, ''))
    setErrors({ name: eName, phone: ePhone })
    if (eName || ePhone) {
      document.getElementById(eName ? 'name' : 'phone')?.focus()
      return
    }
    if (expired || busy) return
    setBusy(true)
    setConflict(null)
    const minWait = new Promise((r) => setTimeout(r, 2300))
    try {
      const [booking] = await Promise.all([api.createBooking({ showtimeId, seatIds, paymentMethod: method, customerName: name.trim(), phone: phone.trim(), extras: basketLines(qty).map((l) => ({ id: l.item.id, qty: l.qty })), credit: creditUsed }), minWait])
      onDone()
      useNotify.getState().onBooked({ bookingId: booking.id, movieId: data.movie.id, cinemaId: data.showtime.cinemaId, date: data.showtime.date, time: data.showtime.time, seats: booking.seats.map((s) => s.id).join(', ') })
      clearFood()
      if (usable.length) useVouchers.getState().markUsed(usable.filter((v) => useIds.includes(v.id)).map((v) => v.id), booking.id)
      nav(`/ticket/${booking.id}`, { state: { fresh: true }, replace: true })
    } catch (err) {
      setBusy(false)
      if (err instanceof SeatConflictError) setConflict(t('conflict', err.seatIds.join(', ')))
      else setConflict(t('error_generic'))
    }
  }

  const seatsTotal = seats.reduce((n, x) => n + x.price, 0)
  const foodTotal = basketTotal(qty)
  const usable = prof && normPhone(phone) === prof.phone ? vouchersOf(allVouchers, prof.phone).filter((v) => !v.usedBookingId) : []
  const gross = seatsTotal + foodTotal
  const creditUsed = Math.min(gross, usable.filter((v) => useIds.includes(v.id)).reduce((n, v) => n + v.value, 0))
  const total = gross - creditUsed
  const title = lang === 'ar' ? data.movie.arabicTitle : data.movie.title
  return (
    <PageFade>
      <div className="ck">
        <header className="ck__bar">
          <Link to={`/showtime/${showtimeId}/seats`} className="backbtn" aria-label={t('back_to_seats')}><IconArrow className="backbtn__ico" /></Link>
          <h1>{t('checkout')}</h1>
          {holdUntil && <span className={`holdtime ${remaining < 60000 ? 'is-low' : ''}`} role="timer" aria-label={t('held_for')}>{mm}:{ss}</span>}
        </header>

        <section className="ckmini" aria-label={t('summary')}>
          <span className="ckmini__art"><Art movie={data.movie} variant="poster" /></span>
          <div className="ckmini__txt">
            <b>{title}</b>
            <span className="num">{formatDate(data.showtime.date, lang)} · {formatTime(data.showtime.time, lang)}</span>
            <span><i className={`hbadge hbadge--${data.hall.hallClass}`}>{t(`hall_class_${data.hall.hallClass}`)}</i> <span className="num">{seats.map((x) => x.id).join(', ')}</span></span>
            {foodTotal > 0 && <span className="num">{basketLines(qty).map((l) => `${l.qty}× ${lang === 'ar' ? l.item.ar : l.item.en}`).join(' · ')}</span>}
          </div>
          <strong className="num">{formatIQD(total, lang)}</strong>
        </section>

        <section className="cksum" aria-label={t('order_summary')}>
          <h2>{t('order_summary')}</h2>
          <ul className="cksum__seats" aria-label={t('seats')}>
            {seats.map((s) => (
              <li key={s.id}>
                <span className="num">{s.id}</span>
                <small>{kind(s).split(' (')[0]}</small>
                <b className="num">{formatIQD(s.price, lang)}</b>
                <button type="button" className="cksum__x" onClick={() => onRemove(s.id)} aria-label={`${t('remove')} ${s.id}`}><IconX width={14} height={14} /></button>
              </li>
            ))}
          </ul>
          <dl className="cksum__rows">
            <div><dt>{t('tickets_subtotal', seats.length)}</dt><dd className="num">{formatIQD(seatsTotal, lang)}</dd></div>
            {basketLines(qty).map((l) => <div key={l.item.id}><dt>{l.qty}× {lang === 'ar' ? l.item.ar : l.item.en}</dt><dd className="num">{formatIQD(l.item.price * l.qty, lang)}</dd></div>)}
            {creditUsed > 0 && <div className="cksum__disc"><dt>{t('voucher_discount')}</dt><dd className="num">−{formatIQD(creditUsed, lang)}</dd></div>}
            <div className="cksum__total"><dt>{t('total')}</dt><dd className="num">{formatIQD(total, lang)}</dd></div>
          </dl>
          {prof && normPhone(phone) === prof.phone && <p className="cksum__pts">{t('earned_points', pointsFor({ total }))}</p>}
          <Link to={`/showtime/${showtimeId}/seats`} className="cksum__edit">{t('edit_seats')}</Link>
        </section>

        {expired && <div className="notice notice--err" role="alert"><IconInfo width={20} height={20} /><span>{t('hold_expired')}</span></div>}
        {conflict && <div className="notice notice--err" role="alert"><IconInfo width={20} height={20} /><span>{conflict}</span></div>}

        <form className="ck__form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="name">{t('full_name')}</label>
            <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={errors.name} aria-describedby={errors.name ? 'name-err' : undefined} />
            {errors.name && <span id="name-err" className="err">{t('err_name')}</span>}
          </div>
          <div className="field">
            <label htmlFor="phone">{t('phone')}</label>
            <input id="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="07701234567" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={errors.phone} aria-describedby="phone-hint" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }} />
            {errors.phone && <span id="phone-hint" className="err">{t('err_phone')}</span>}
          </div>

          <details className="foodpick foodpick--fold" open={foodOpen} onToggle={(e) => setFoodOpen((e.currentTarget as HTMLDetailsElement).open)}>
            <summary>{t('add_food')}{foodTotal > 0 && <b className="num"> · {formatIQD(foodTotal, lang)}</b>}</summary>
            <ul>
              {EXTRAS.map((i) => (
                <li key={i.id}>
                  <span className="xrow__dot" style={{ background: i.tone }} aria-hidden />
                  <span className="foodpick__name"><b>{lang === 'ar' ? i.ar : i.en}</b><small className="num">{formatIQD(i.price, lang)}</small></span>
                  <div className="stepper" role="group" aria-label={lang === 'ar' ? i.ar : i.en}>
                    <button type="button" onClick={() => addFood(i.id, -1)} disabled={!qty[i.id]} aria-label="−"><IconMinus width={16} height={16} /></button>
                    <output className="num">{qty[i.id] ?? 0}</output>
                    <button type="button" onClick={() => addFood(i.id, 1)} aria-label="+"><IconPlus width={16} height={16} /></button>
                  </div>
                </li>
              ))}
            </ul>
            {foodTotal > 0 && <p className="foodpick__sum" aria-live="polite"><span>{t('food_subtotal')}</span><b className="num">{formatIQD(foodTotal, lang)}</b></p>}
          </details>

          {usable.length > 0 && (
            <fieldset className="foodpick vpick">
              <legend>{t('use_voucher')}</legend>
              <ul>
                {usable.map((v) => (
                  <li key={v.id}>
                    <label>
                      <input type="checkbox" checked={useIds.includes(v.id)} onChange={(e) => setUseIds((ids) => (e.target.checked ? [...ids, v.id] : ids.filter((x) => x !== v.id)))} />
                      <span className="foodpick__name"><b className="num">{formatIQD(v.value, lang)}</b><small className="num" dir="ltr">{v.code}</small></span>
                    </label>
                  </li>
                ))}
              </ul>
              {creditUsed > 0 && <p className="foodpick__sum" aria-live="polite"><span>{t('voucher_discount')}</span><b className="num">−{formatIQD(creditUsed, lang)}</b></p>}
            </fieldset>
          )}

          <div role="radiogroup" aria-label={t('payment')} className="pay pay--compact">
            {METHODS.map((m) => (
              <button type="button" key={m.id} role="radio" aria-checked={method === m.id} className="pay__opt" onClick={() => setMethod(m.id)}>
                <span className="pay__ico"><m.icon width={20} height={20} /></span>
                <span><strong>{t(m.label)}</strong><small>{t(m.desc)}</small></span>
                <span className="radio" aria-hidden />
              </button>
            ))}
          </div>

          {method !== 'cash' && <p className="ck__note" role="note"><IconInfo width={16} height={16} /> {t('pay_demo_note')}</p>}

          <button type="submit" className="btn btn--red btn--block" disabled={expired || busy}>
            {busy ? t('confirming') + '…' : <>{t('confirm_booking')} · <span className="num">{formatIQD(total, lang)}</span></>}
          </button>
          <p className="ck__demo">{t('demo_payment')}</p>
        </form>
      </div>

      <AnimatePresence>
        {busy && <Leader />}
      </AnimatePresence>
    </PageFade>
  )
}

/** Film-leader countdown shown while the (mock) booking is written. */
function Leader() {
  const { t } = useI18n()
  const [n, setN] = useState(3)
  useEffect(() => {
    const id = window.setInterval(() => setN((v) => Math.max(1, v - 1)), 700)
    return () => window.clearInterval(id)
  }, [])
  return (
    <motion.div className="leader" role="status" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div className="leader__ring">
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(242,236,228,.15)" strokeWidth="1" />
          <motion.circle cx="50" cy="50" r="46" fill="none" stroke="#e5423f" strokeWidth="1.6" strokeLinecap="round" transform="rotate(-90 50 50)" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease: 'linear' }} />
          <path d="M4 50h92M50 4v92" stroke="rgba(242,236,228,.12)" strokeWidth=".6" />
        </svg>
        <AnimatePresence mode="wait">
          <motion.b key={n} className="num" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.28 }}>{n}</motion.b>
        </AnimatePresence>
      </div>
      <p>{t('confirming')}…</p>
    </motion.div>
  )
}
