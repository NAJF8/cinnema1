import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useI18n } from '../i18n'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { loyalty, normPhone, pointsFor, TIERS, useProfile } from '../state/profile'
import { REWARDS, spentPoints, useVouchers, vouchersOf } from '../state/vouchers'
import { Footer, PageFade } from '../components/Chrome'
import { formatIQD } from '../lib/format'
import { fileToAvatar } from '../lib/avatar'
import { Dialog } from '../components/BottomSheet'

export default function Account() {
  const { t, lang } = useI18n()
  const { profile, create, clear, setAvatar, rename } = useProfile()
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editErr, setEditErr] = useState(false)
  const [signOut, setSignOut] = useState(false)
  const saveName = (e: React.FormEvent) => {
    e.preventDefault()
    if (editName.trim().length < 2) return setEditErr(true)
    rename(editName)
    setEditing(false)
    setEditErr(false)
  }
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

  const allVouchers = useVouchers((s) => s.vouchers)
  const redeem = useVouchers((s) => s.redeem)
  const [msg, setMsg] = useState<string | null>(null)
  const mine = profile ? vouchersOf(allVouchers, profile.phone) : []
  const L = profile && res.status === 'ready' ? loyalty(res.data, profile.phone, spentPoints(allVouchers, profile.phone)) : null
  const ready = mine.filter((v) => !v.usedBookingId).length
  const doRedeem = (id: string) => {
    if (!profile || !L) return
    const v = redeem(profile.phone, id, L.balance)
    setMsg(v ? t('redeemed_ok', v.code) : null)
  }
  const history = L
    ? [
        ...L.mine.map((b) => ({ key: b.id, at: Date.parse(b.createdAt), pts: pointsFor(b), label: b.id })),
        ...mine.map((v) => ({ key: v.id, at: v.at, pts: -v.cost, label: t('history_redeem') })),
      ]
        .sort((a, b) => b.at - a.at)
        .slice(0, 12)
    : []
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
              <div className="lcard__pts"><b className="num">{L ? L.balance : '—'}</b><span>{t('points')}</span></div>
              <div className="lcard__bottom">
                <span className="lcard__name">{profile.avatar && <img className="lcard__ph" src={profile.avatar} alt="" />}{profile.name}</span>
                <span className="lcard__id num" dir="ltr">{profile.memberId}</span>
              </div>
            </motion.section>

            {L && (
              <div className="acc__prog">
                <div className="acc__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(L.progress * 100)}><i style={{ width: `${L.progress * 100}%` }} /></div>
                <small>{L.next ? t('to_next_tier', L.toNext, t(`tier_${L.next.id}`)) : t('top_tier')} · {t('pts_lifetime', L.points)}</small>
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

            <section className="accsec accme" aria-labelledby="acc-me">
              <h2 id="acc-me">{t('acc_details')}</h2>
              {editing ? (
                <form className="accme__edit" onSubmit={saveName} noValidate>
                  <div className="field">
                    <label htmlFor="en">{t('full_name')}</label>
                    <input id="en" autoComplete="name" value={editName} onChange={(e) => setEditName(e.target.value)} aria-invalid={editErr} autoFocus />
                    {editErr && <span className="err">{t('err_name')}</span>}
                  </div>
                  <div className="setbtns">
                    <button className="btn btn--red" type="submit">{t('save')}</button>
                    <button className="btn btn--ghost" type="button" onClick={() => { setEditing(false); setEditErr(false) }}>{t('cancel')}</button>
                  </div>
                </form>
              ) : (
                <dl className="accme__rows">
                  <div><dt>{t('full_name')}</dt><dd>{profile.name}</dd></div>
                  <div><dt>{t('phone')}</dt><dd className="num" dir="ltr">{profile.phone}</dd></div>
                  <div><dt>{t('acc_member')}</dt><dd className="num" dir="ltr">{profile.memberId}</dd></div>
                  <div><dt>{t('acc_since')}</dt><dd>{new Date(profile.since).toLocaleDateString(lang === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' })}</dd></div>
                </dl>
              )}
              {!editing && <button type="button" className="btn btn--ghost accme__btn" onClick={() => { setEditName(profile.name); setEditing(true) }}>{t('acc_edit')}</button>}
              <p className="accsec__note">{t('acc_phone_fixed')}</p>
            </section>

            <section className="accsec" aria-labelledby="acc-stats">
              <h2 id="acc-stats">{t('acc_stats')}</h2>
              <div className="stats">
                <Link to="/tickets" className="stat"><b className="num">{L?.mine.length ?? 0}</b><span>{t('bookings_count')}</span></Link>
                <div className="stat"><b className="num">{formatIQD(L?.mine.reduce((n, b) => n + b.total, 0) ?? 0, lang)}</b><span>{t('total_spent')}</span></div>
                <div className="stat"><b className="num">{ready}</b><span>{t('acc_vouchers_n')}</span></div>
              </div>
            </section>

            <section className="accsec" aria-labelledby="acc-rw">
              <h2 id="acc-rw">{t('rewards_title')}</h2>
              <p className="accsec__note">{t('rewards_note')}</p>
              <ul className="rewards">
                {REWARDS.map((r) => {
                  const ok = !!L && L.balance >= r.cost
                  return (
                    <li key={r.id}>
                      <span><b className="num">{t('reward_label', formatIQD(r.value, lang))}</b><small className="num">{r.cost} {t('points')}{!ok && L ? ` · ${t('redeem_need', r.cost - L.balance)}` : ''}</small></span>
                      <button type="button" className="btn btn--red" disabled={!ok} onClick={() => doRedeem(r.id)}>{t('redeem')}</button>
                    </li>
                  )
                })}
              </ul>
              <p className="sr-only" role="status" aria-live="polite">{msg}</p>
              {msg && <p className="accsec__ok">{msg}</p>}
            </section>

            <section className="accsec" aria-labelledby="acc-wal">
              <h2 id="acc-wal">{t('wallet_title')}</h2>
              {mine.length === 0 ? <p className="accsec__note">{t('wallet_empty')}</p> : (
                <ul className="wallet">
                  {mine.map((v) => (
                    <li key={v.id} className={v.usedBookingId ? 'is-used' : ''}>
                      <span><b className="num">{formatIQD(v.value, lang)}</b><small className="num" dir="ltr">{v.code}</small></span>
                      <i>{v.usedBookingId ? t('voucher_used') : t('voucher_ready')}</i>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <details className="accsec accfold">
              <summary>{t('history_title')}</summary>
              {history.length === 0 ? <p className="accsec__note">{t('history_empty')}</p> : (
                <ul className="hist">
                  {history.map((h) => (
                    <li key={h.key}>
                      <span><b className="num" dir="ltr">{h.label}</b><small className="num">{new Date(h.at).toLocaleDateString(lang === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small></span>
                      <strong className={`num ${h.pts < 0 ? 'neg' : 'pos'}`} dir="ltr">{h.pts > 0 ? '+' : ''}{h.pts}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </details>

            <details className="accsec accfold">
              <summary>{t('tiers_title')}</summary>
              <ol className="tiers">
                {TIERS.map((tr, i) => (
                  <li key={tr.id} className={L?.tier === tr.id ? 'is-on' : ''}>
                    <b>{t(`tier_${tr.id}`)}</b>
                    <small className="num">{t('tier_range', tr.min, TIERS[i + 1] ? ` – ${TIERS[i + 1].min - 1}` : '+')}</small>
                  </li>
                ))}
              </ol>
              <p className="accsec__note"><b>{t('how_points')}</b> {t('how_points_d')}</p>
            </details>
          </>
        )}

        <ul className="xlist">
          <li className="xrow"><span><b>{t('fav_title')}</b></span><Link to="/favorites" className="chip num">{t('fav_open')}</Link></li>
          <li className="xrow"><span><b>{t('settings_title')}</b></span><Link to="/settings" className="chip num">{t('fav_open')}</Link></li>
        </ul>
        {profile && <button className="btn btn--ghost btn--block" onClick={() => setSignOut(true)}>{t('sign_out')}</button>}
        <Dialog open={signOut} title={t('sign_out')} onClose={() => setSignOut(false)} actions={<><button className="dlg-btn" onClick={() => setSignOut(false)}>{t('cancel')}</button><button className="dlg-btn dlg-btn--fill" onClick={() => { clear(); setSignOut(false) }}>{t('sign_out')}</button></>}>
          {t('acc_signout_body')}
        </Dialog>
        <p className="ck__demo">{t('account_demo')}</p>
      </div>
      <Footer />
    </PageFade>
  )
}
