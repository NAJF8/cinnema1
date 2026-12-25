import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { Footer, PageFade } from '../components/Chrome'
import { formatIQD } from '../lib/format'
import { IconMinus, IconPlus } from '../components/Icons'
import { EXTRAS as ITEMS } from '../data/extras'
import { basketTotal, useBasket } from '../state/basket'
import { useBooking } from '../state/booking'

export default function Extras() {
  const { t, lang } = useI18n()
  const qty = useBasket((x) => x.qty)
  const add = useBasket((x) => x.add)
  const clear = useBasket((x) => x.clear)
  const hasSeats = useBooking((x) => x.seatIds.length > 0)
  const lines = ITEMS.filter((i) => qty[i.id] > 0)
  const total = basketTotal(qty)
  return (
    <PageFade>
      <div className="container page">
        <h1 className="display page__title">{t('extras_title')}</h1>
        <p style={{ color: 'var(--mute)' }}>{t('extras_note')}</p>
        {hasSeats && lines.length > 0 && <Link className="btn btn--red" to="/checkout">{t('extras_to_checkout')}</Link>}
        <ul className="xlist">
          {ITEMS.map((i) => (
            <li key={i.id} className="xrow">
              <span className="xrow__dot" style={{ background: i.tone }} aria-hidden />
              <span><b>{lang === 'ar' ? i.ar : i.en}</b><small className="num">{formatIQD(i.price, lang)}</small></span>
              <div className="stepper" role="group" aria-label={lang === 'ar' ? i.ar : i.en}>
                <button onClick={() => add(i.id, -1)} disabled={!qty[i.id]} aria-label="−"><IconMinus width={16} height={16} /></button>
                <output className="num">{qty[i.id] ?? 0}</output>
                <button onClick={() => add(i.id, 1)} aria-label="+"><IconPlus width={16} height={16} /></button>
              </div>
            </li>
          ))}
        </ul>
        <div className="xcart" aria-live="polite">
          <b>{t('cart')}</b>
          {lines.length === 0 ? <span style={{ color: 'var(--mute)' }}>{t('cart_empty')}</span> : <>
            <span className="num">{lines.map((i) => `${qty[i.id]}× ${lang === 'ar' ? i.ar : i.en}`).join(' · ')}</span>
            <strong className="num">{formatIQD(total, lang)}</strong>
            <button className="btn btn--ghost" onClick={() => clear()}>{t('clear_cart')}</button>
          </>}
        </div>
      </div>
      <Footer />
    </PageFade>
  )
}
