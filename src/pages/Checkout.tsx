import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { api, SeatConflictError } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { useI18n, type Key } from '../i18n'
import { useBooking } from '../state/booking'
import type { PaymentMethod } from '../domain/types'
import { SummaryBody, TotalRow, sortSeats } from '../components/Summary'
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
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [errors, setErrors] = useState<{ name?: boolean; phone?: boolean }>({})
  const [busy, setBusy] = useState(false)
  const [conflict, setConflict] = useState<string | null>(null)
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
      const [booking] = await Promise.all([api.createBooking({ showtimeId, seatIds, paymentMethod: method, customerName: name.trim(), phone: phone.trim() }), minWait])
      onDone()
      nav(`/ticket/${booking.id}`, { state: { fresh: true }, replace: true })
    } catch (err) {
      setBusy(false)
      if (err instanceof SeatConflictError) setConflict(t('conflict', err.seatIds.join(', ')))
      else setConflict(t('error_generic'))
    }
  }

  return (
    <PageFade>
      <div className="container page">
        <p className="eyebrow">{t('summary')}</p>
        <h1 className="display page__title" style={{ fontSize: 'clamp(40px,6vw,72px)' }}>{t('checkout')}</h1>
        <div className="checkout">
          <form className="form" onSubmit={submit} noValidate>
            {holdUntil && (
              <p className={`hold ${remaining < 60000 ? 'is-low' : ''}`} role="timer">
                {t('held_for')} <b>{mm}:{ss}</b>
              </p>
            )}
            {expired && (
              <div className="notice notice--err" role="alert"><IconInfo width={20} height={20} /><span>{t('hold_expired')}</span></div>
            )}
            {conflict && (
              <div className="notice notice--err" role="alert"><IconInfo width={20} height={20} /><span>{conflict}</span></div>
            )}
            <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 18 }}>
              <legend className="eyebrow" style={{ marginBottom: 14 }}>{t('your_details')}</legend>
              <div className="field">
                <label htmlFor="name">{t('full_name')}</label>
                <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={errors.name} aria-describedby={errors.name ? 'name-err' : undefined} />
                {errors.name && <span id="name-err" className="err">{t('err_name')}</span>}
              </div>
              <div className="field">
                <label htmlFor="phone">{t('phone')}</label>
                <input id="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="07701234567" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={errors.phone} aria-describedby="phone-hint" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }} />
                {errors.phone ? <span id="phone-hint" className="err">{t('err_phone')}</span> : <span id="phone-hint" className="hint">{t('phone_hint')}</span>}
              </div>
            </fieldset>

            <div role="radiogroup" aria-labelledby="pay-h" className="pay">
              <p id="pay-h" className="eyebrow" style={{ marginBottom: 4 }}>{t('payment')}</p>
              {METHODS.map((m) => (
                <button type="button" key={m.id} role="radio" aria-checked={method === m.id} className="pay__opt" onClick={() => setMethod(m.id)}>
                  <span className="pay__ico"><m.icon width={22} height={22} /></span>
                  <span><strong>{t(m.label)}</strong><small>{t(m.desc)}</small></span>
                  <span className="radio" aria-hidden />
                </button>
              ))}
            </div>
            <div className="notice"><IconInfo width={20} height={20} /><span>{t('demo_payment')}</span></div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn--red" disabled={expired || busy}>
                {t('confirm_booking')} <IconArrow className="arrow" />
              </button>
              <Link className="btn btn--ghost" to={`/showtime/${showtimeId}/seats`}>{t('back_to_seats')}</Link>
            </div>
          </form>

          <aside className="recap" aria-label={t('summary')}>
            <SummaryBody data={{ ...data, seats }} onRemove={seats.length > 1 ? onRemove : undefined} />
            <div className="sum__foot"><TotalRow seats={seats} /></div>
          </aside>
        </div>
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
