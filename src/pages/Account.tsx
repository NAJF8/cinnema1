import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { Footer, PageFade } from '../components/Chrome'

export default function Account() {
  const { t, lang, setLang } = useI18n()
  const res = useAsync(() => api.listBookings(), [])
  const n = res.status === 'ready' ? res.data.length : 0
  return (
    <PageFade>
      <div className="container page" style={{ maxWidth: 620 }}>
        <h1 className="display page__title">{t('account_title')}</h1>
        <p style={{ color: 'var(--mute)' }}>{t('account_demo')}</p>
        <ul className="xlist">
          <li className="xrow"><span><b>{t('bookings_count')}</b></span><Link to="/tickets" className="chip num">{n}</Link></li>
          <li className="xrow">
            <span><b>{t('language')}</b></span>
            <div className="seg" role="radiogroup" aria-label={t('language')}>
              <button role="radio" aria-checked={lang === 'ar'} className="opt" onClick={() => setLang('ar')}>العربية</button>
              <button role="radio" aria-checked={lang === 'en'} className="opt" onClick={() => setLang('en')}>English</button>
            </div>
          </li>
          <li className="xrow"><span><b>{t('pay_methods')}</b><small>{t('pay_cash')} · ZainCash · AsiaPay</small></span></li>
        </ul>
      </div>
      <Footer />
    </PageFade>
  )
}
