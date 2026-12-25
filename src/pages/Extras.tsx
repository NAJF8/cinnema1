import { useState } from 'react'
import { useI18n } from '../i18n'
import { Footer, PageFade } from '../components/Chrome'
import { formatIQD } from '../lib/format'
import { IconMinus, IconPlus } from '../components/Icons'

const ITEMS = [
  { id: 'pop-l', ar: 'فشار كبير', en: 'Large popcorn', price: 6000, tone: '#e1121a' },
  { id: 'pop-m', ar: 'فشار وسط', en: 'Medium popcorn', price: 4500, tone: '#e1121a' },
  { id: 'nachos', ar: 'ناتشوز بالجبن', en: 'Cheese nachos', price: 5500, tone: '#c9811a' },
  { id: 'cola', ar: 'مشروب غازي', en: 'Soft drink', price: 2500, tone: '#6b1b1b' },
  { id: 'water', ar: 'ماء', en: 'Water', price: 1000, tone: '#2a6fb8' },
  { id: 'combo', ar: 'كومبو (فشار + مشروبان)', en: 'Combo (popcorn + 2 drinks)', price: 10500, tone: '#b8871d' },
]

export default function Extras() {
  const { t, lang } = useI18n()
  const [qty, setQty] = useState<Record<string, number>>({})
  const set = (id: string, d: number) => setQty((q) => ({ ...q, [id]: Math.max(0, (q[id] ?? 0) + d) }))
  const lines = ITEMS.filter((i) => qty[i.id] > 0)
  const total = lines.reduce((n, i) => n + i.price * qty[i.id], 0)
  return (
    <PageFade>
      <div className="container page">
        <h1 className="display page__title">{t('extras_title')}</h1>
        <p style={{ color: 'var(--mute)' }}>{t('extras_note')}</p>
        <ul className="xlist">
          {ITEMS.map((i) => (
            <li key={i.id} className="xrow">
              <span className="xrow__dot" style={{ background: i.tone }} aria-hidden />
              <span><b>{lang === 'ar' ? i.ar : i.en}</b><small className="num">{formatIQD(i.price, lang)}</small></span>
              <div className="stepper" role="group" aria-label={lang === 'ar' ? i.ar : i.en}>
                <button onClick={() => set(i.id, -1)} disabled={!qty[i.id]} aria-label="−"><IconMinus width={16} height={16} /></button>
                <output className="num">{qty[i.id] ?? 0}</output>
                <button onClick={() => set(i.id, 1)} aria-label="+"><IconPlus width={16} height={16} /></button>
              </div>
            </li>
          ))}
        </ul>
        <div className="xcart" aria-live="polite">
          <b>{t('cart')}</b>
          {lines.length === 0 ? <span style={{ color: 'var(--mute)' }}>{t('cart_empty')}</span> : <>
            <span className="num">{lines.map((i) => `${qty[i.id]}× ${lang === 'ar' ? i.ar : i.en}`).join(' · ')}</span>
            <strong className="num">{formatIQD(total, lang)}</strong>
            <button className="btn btn--ghost" onClick={() => setQty({})}>{t('clear_cart')}</button>
          </>}
        </div>
      </div>
      <Footer />
    </PageFade>
  )
}
