import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useI18n } from '../i18n'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { loyalty, normPhone, useProfile } from '../state/profile'
import { Footer, PageFade } from '../components/Chrome'
import { formatIQD } from '../lib/format'
import { fileToAvatar } from '../lib/avatar'

export default function Account() {
  const { t, lang, setLang } = useI18n()
  const { profile, create, clear, setAvatar } = useProfile()
  const [photoErr, setPhotoErr] = useState(false)
  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      setAvatar(await fileToAvatar(f))
      setPhotoErr(false)
    } catch {
      setPhotoErr(true)
    }
  }
  const res = useAsync(() => api.listBookings(), [])
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [err, setErr] = useState<{ name?: boolean; phone?: boolean }>({})

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const en = name.trim().length < 2
    const ep = !/^(\+?964|0)?7\d{9}$/.test(phone.replace(/[\s-]/g, ''))
    setErr({ name: en, phone: ep })
    if (!en && !ep) create(name, normPhone(phone))
  }

  const L = profile && res.status === 'ready' ? loyalty(res.data, profile.phone) : null
  return (
    <PageFade>
      <div className="acc">
        <h1>{t('account_title')}</h1>

        {!profile ? (
          <form className="acc__form" onSubmit={submit} noValidate>
            <p className="acc__lead">{t('loyalty_join')}</p>
            <div className="field">
              <label htmlFor="an">{t('full_name')}</label>
              <input id="an" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={err.name} />
              {err.name && <span className="err">{t('err_name')}</span>}
            </div>
            <div className="field">
              <label htmlFor="ap">{t('phone')}</label>
              <input id="ap" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="07701234567" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={err.phone} style={{ textAlign: lang === 'ar' ? 'right' : 'left' }} />
              {err.phone && <span className="err">{t('err_phone')}</span>}
            </div>
            <button className="btn btn--red btn--block" type="submit">{t('loyalty_create')}</button>
          </form>
        ) : (
          <>
            <motion.section className={`lcard lcard--${L?.tier ?? 'silver'}`} initial={{ opacity: 0, y: 14, rotateX: 8 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} aria-label={t('loyalty_card')}>
              <div className="lcard__top">
                <img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="" width={78} height={45} />
                <span className="lcard__tier">{t(`tier_${L?.tier ?? 'silver'}`)}</span>
              </div>
              <div className="lcard__pts"><b className="num">{L ? L.points : '—'}</b><span>{t('points')}</span></div>
              <div className="lcard__bottom">
                <span className="lcard__name">{profile.avatar && <img className="lcard__ph" src={profile.avatar} alt="" />}{profile.name}</span>
                <span className="lcard__id num" dir="ltr">{profile.memberId}</span>
              </div>
            </motion.section>

            {L && (
              <div className="acc__prog">
                <div className="acc__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(L.progress * 100)}><i style={{ width: `${L.progress * 100}%` }} /></div>
                <small>{L.next ? t('to_next_tier', L.toNext, t(`tier_${L.next.id}`)) : t('top_tier')}</small>
              </div>
            )}

            <div className="avatar-row">
              <span className="avatar" aria-hidden>{profile.avatar ? <img src={profile.avatar} alt="" /> : <b>{profile.name.trim().charAt(0)}</b>}</span>
              <div className="avatar-actions">
                <label className="btn btn--ghost avatar-btn">
                  <input type="file" accept="image/*" onChange={onPhoto} />
                  {profile.avatar ? t('photo_change') : t('photo_add')}
                </label>
                {profile.avatar && <button type="button" className="btn btn--ghost" onClick={() => setAvatar(null)}>{t('photo_remove')}</button>}
              </div>
              {photoErr && <span className="err" role="alert">{t('photo_err')}</span>}
            </div>

            <ul className="xlist">
              <li className="xrow"><span><b>{t('bookings_count')}</b></span><Link to="/tickets" className="chip num">{L?.mine.length ?? 0}</Link></li>
              <li className="xrow"><span><b>{t('total_spent')}</b></span><span className="num">{formatIQD(L?.mine.reduce((n, b) => n + b.total, 0) ?? 0, lang)}</span></li>
              <li className="xrow"><span><b>{t('how_points')}</b><small>{t('how_points_d')}</small></span></li>
            </ul>
          </>
        )}

        <ul className="xlist">
          <li className="xrow"><span><b>{t('fav_title')}</b></span><Link to="/favorites" className="chip num">{t('fav_open')}</Link></li>
          <li className="xrow">
            <span><b>{t('language')}</b></span>
            <div className="seg" role="radiogroup" aria-label={t('language')}>
              <button role="radio" aria-checked={lang === 'ar'} className="opt" onClick={() => setLang('ar')}>العربية</button>
              <button role="radio" aria-checked={lang === 'en'} className="opt" onClick={() => setLang('en')}>English</button>
            </div>
          </li>
        </ul>
        {profile && <button className="btn btn--ghost btn--block" onClick={clear}>{t('sign_out')}</button>}
        <p className="ck__demo">{t('account_demo')}</p>
      </div>
      <Footer />
    </PageFade>
  )
}
