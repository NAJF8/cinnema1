import { NavLink, useLocation } from 'react-router-dom'
import { BottomSheet } from './BottomSheet'
import { useI18n } from '../i18n'
import { useApp } from '../state/app'
import { cinemas } from '../data/seed'
import { IconPin, IconTicket, IconFilm, IconBuilding, IconBasket, IconUser } from './Icons'

export function LocationSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useI18n()
  const { cinemaId, setCinema } = useApp()
  return (
    <BottomSheet open={open} onClose={onClose} label={t('select_location')}>
      <h2 className="sheet__title">{t('select_location')}</h2>
      <div role="radiogroup" aria-label={t('select_location')} className="loclist">
        {cinemas.map((c) => (
          <button key={c.id} role="radio" aria-checked={cinemaId === c.id} className="locrow" onClick={() => { setCinema(c.id); onClose() }}>
            <span>
              <b>{lang === 'ar' ? c.nameAr : c.name}</b>
              <small>{lang === 'ar' ? c.cityAr : c.city}</small>
            </span>
            <i className="radio" aria-hidden />
          </button>
        ))}
      </div>
    </BottomSheet>
  )
}

export function LocationButton({ onClick }: { onClick: () => void }) {
  const { lang, t } = useI18n()
  const cinemaId = useApp((s) => s.cinemaId)
  const c = cinemas.find((x) => x.id === cinemaId) ?? cinemas[0]
  return (
    <button className="locbtn" onClick={onClick} aria-haspopup="dialog" aria-label={`${t('select_location')}: ${lang === 'ar' ? c.nameAr : c.name}`}>
      <IconPin width={16} height={16} />
      <span>{lang === 'ar' ? c.nameAr : c.name}</span>
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
    </button>
  )
}

/** Bottom tab bar (phones/tablets). Hidden while picking seats, in checkout and in the embedded picker. */
export function TabBar() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  if (/^\/(showtime|checkout|embed)/.test(pathname)) return null
  return (
    <nav className="tabbar" aria-label="Primary">
      <NavLink to="/" end className={() => (pathname === '/' || pathname.startsWith('/movie') ? 'is-on' : '')}><IconFilm /><span>{t('tab_movies')}</span></NavLink>
      <NavLink to="/cinemas"><IconBuilding /><span>{t('tab_cinemas')}</span></NavLink>
      <NavLink to="/extras"><IconBasket /><span>{t('tab_extras')}</span></NavLink>
      <NavLink to="/tickets" className={() => (pathname.startsWith('/tickets') || pathname.startsWith('/ticket/') ? 'is-on' : '')}><IconTicket /><span>{t('tab_tickets')}</span></NavLink>
      <NavLink to="/account"><IconUser /><span>{t('tab_account')}</span></NavLink>
    </nav>
  )
}
