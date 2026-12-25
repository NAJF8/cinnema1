import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useApp } from '../state/app'
import { useNotify, LEADS, DEFAULT_LEAD } from '../state/notify'
import { useFavorites } from '../state/favorites'
import { cinemas } from '../data/seed'
import { cinemaName } from '../lib/names'
import { Dialog } from '../components/BottomSheet'
import { Footer, PageFade } from '../components/Chrome'

const PREFIX = 'cinema-iraq.'

function ownKeys(): string[] {
  const out: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && k.startsWith(PREFIX)) out.push(k)
  }
  return out
}

export default function Settings() {
  const { t, lang, setLang } = useI18n()
  const { cinemaId, setCinema } = useApp()
  const defaultLead = useNotify((s) => s.defaultLead ?? DEFAULT_LEAD)
  const setDefaultLead = useNotify((s) => s.setDefaultLead)
  const clearNotifs = useNotify((s) => s.clear)
  const clearFavs = useFavorites((s) => s.clear)
  const [perm, setPerm] = useState<NotificationPermission | 'none'>(typeof Notification === 'undefined' ? 'none' : Notification.permission)
  const [wipe, setWipe] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const allow = async () => {
    try {
      setPerm(await Notification.requestPermission())
    } catch {
      setPerm('denied')
    }
  }
  const exportData = () => {
    const data: Record<string, unknown> = {}
    for (const k of ownKeys()) {
      if (k.includes('profile')) {
        // The avatar photo can be large; leave it out of the export.
        try {
          const p = JSON.parse(localStorage.getItem(k) ?? 'null')
          if (p && typeof p === 'object') delete p.avatar
          data[k] = p
          continue
        } catch {
          /* fall through */
        }
      }
      try {
        data[k] = JSON.parse(localStorage.getItem(k) ?? 'null')
      } catch {
        data[k] = localStorage.getItem(k)
      }
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'iraqi-cinema-my-data.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    setMsg(t('set_exported'))
  }
  const wipeAll = () => {
    ownKeys().forEach((k) => localStorage.removeItem(k))
    sessionStorage.clear()
    window.location.assign(import.meta.env.BASE_URL)
  }

  return (
    <PageFade>
      <div className="acc">
        <h1>{t('settings_title')}</h1>

        <section className="accsec" aria-labelledby="s-gen">
          <h2 id="s-gen">{t('set_general')}</h2>
          <div className="setrow">
            <span><b>{t('language')}</b></span>
            <div className="seg" role="radiogroup" aria-label={t('language')}>
              <button role="radio" aria-checked={lang === 'ar'} className="opt" onClick={() => setLang('ar')}>العربية</button>
              <button role="radio" aria-checked={lang === 'en'} className="opt" onClick={() => setLang('en')}>English</button>
            </div>
          </div>
          <label className="setrow">
            <span><b>{t('my_cinema')}</b><small>{t('set_cinema_d')}</small></span>
            <select className="setselect" value={cinemaId} onChange={(e) => setCinema(e.target.value)}>
              {cinemas.map((c) => <option key={c.id} value={c.id}>{cinemaName(c, lang)}</option>)}
            </select>
          </label>
        </section>

        <section className="accsec" aria-labelledby="s-not">
          <h2 id="s-not">{t('notif_title')}</h2>
          <div className="setrow setrow--col">
            <span><b>{t('set_default_remind')}</b><small>{t('set_default_remind_d')}</small></span>
            <div className="remind__chips" role="radiogroup" aria-label={t('set_default_remind')}>
              <button type="button" role="radio" aria-checked={defaultLead === 0} onClick={() => setDefaultLead(0)}>{t('remind_off')}</button>
              {LEADS.map((m) => <button key={m} type="button" role="radio" aria-checked={defaultLead === m} onClick={() => setDefaultLead(m)}>{t(`chip_${m}` as 'chip_30')}</button>)}
            </div>
          </div>
          <div className="setrow">
            <span><b>{t('set_browser_alerts')}</b><small>{perm === 'granted' ? t('remind_enabled') : perm === 'denied' ? t('remind_blocked') : perm === 'none' ? t('set_no_support') : t('set_alerts_d')}</small></span>
            {perm === 'default' && <button type="button" className="btn btn--ghost" onClick={allow}>{t('remind_allow')}</button>}
          </div>
        </section>

        <section className="accsec" aria-labelledby="s-data">
          <h2 id="s-data">{t('set_data')}</h2>
          <p className="accsec__note">{t('set_data_d')}</p>
          <div className="setbtns">
            <button type="button" className="btn btn--ghost" onClick={exportData}>{t('set_export')}</button>
            <button type="button" className="btn btn--ghost" onClick={() => { clearFavs(); setMsg(t('set_done')) }}>{t('fav_clear')}</button>
            <button type="button" className="btn btn--ghost" onClick={() => { clearNotifs(); setMsg(t('set_done')) }}>{t('notif_clear')}</button>
            <button type="button" className="btn btn--ghost setbtns__danger" onClick={() => setWipe(true)}>{t('set_wipe')}</button>
          </div>
          <p className="sr-only" role="status" aria-live="polite">{msg}</p>
          {msg && <p className="accsec__ok">{msg}</p>}
        </section>

        <section className="accsec" aria-labelledby="s-about">
          <h2 id="s-about">{t('set_about')}</h2>
          <p className="accsec__note">{t('account_demo')}</p>
          <p className="accsec__note">{t('footer_rights')}</p>
          <Link to="/account" className="cksum__edit">{t('account_title')}</Link>
        </section>
      </div>
      <Dialog open={wipe} title={t('set_wipe')} onClose={() => setWipe(false)} actions={<><button className="dlg-btn" onClick={() => setWipe(false)}>{t('cancel')}</button><button className="dlg-btn dlg-btn--fill" onClick={wipeAll}>{t('set_wipe_yes')}</button></>}>
        {t('set_wipe_body')}
      </Dialog>
      <Footer />
    </PageFade>
  )
}
