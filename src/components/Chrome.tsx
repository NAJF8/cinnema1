import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useI18n } from '../i18n'
import { LocationButton, LocationSheet } from './AppChrome'
import { BellButton } from './Notifications'
import { SearchButton } from './SearchOverlay'

export function Header() {
  const { t, lang, setLang } = useI18n()
  const loc = useLocation()
  const [solid, setSolid] = useState(false)
  const [locOpen, setLocOpen] = useState(false)
  const forceSolid = loc.pathname.startsWith('/showtime') || loc.pathname.startsWith('/tickets') || loc.pathname.startsWith('/movies')
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={`header ${solid || forceSolid ? 'is-solid' : ''}`}>
      <div className="container header__in">
        <Link to="/" className="brand" aria-label={t('brand')}>
          <img className="brand__logo" src={`${import.meta.env.BASE_URL}brand/logo.png`} alt={t('brand')} width={90} height={52} />
        </Link>
        <LocationButton onClick={() => setLocOpen(true)} />
        <nav className="nav" aria-label="Primary">
          <NavLink to="/" end className="nav__link">{t('nav_movies')}</NavLink>
          <NavLink to="/cinemas" className="nav__link">{t('tab_cinemas')}</NavLink>
          <NavLink to="/extras" className="nav__link">{t('tab_extras')}</NavLink>
          <NavLink to="/account" className="nav__link">{t('tab_account')}</NavLink>
          <NavLink to="/favorites" className="nav__link">{t('fav_nav')}</NavLink>
          <NavLink to="/tickets" className="nav__link">{t('nav_tickets')}</NavLink>
          <SearchButton />
          <BellButton />
          <button className="lang" aria-label={t('lang_switch')} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} lang={lang === 'ar' ? 'en' : 'ar'}>
            <span className="lang__full">{t('lang_switch')}</span><span className="lang__short" aria-hidden>{lang === 'ar' ? 'EN' : 'ع'}</span>
          </button>
        </nav>
      </div>
      <LocationSheet open={locOpen} onClose={() => setLocOpen(false)} />
    </header>
  )
}

export function Footer() {
  const { t } = useI18n()
  return (
    <footer className="footer">
      <div className="container">
        <span className="footer__brand"><img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="" width={56} height={32} /> © 2026 Iraqi Cinema</span>
        <span>{t('footer_rights')}</span>
        <span>{t('footer_demo')}</span>
      </div>
    </footer>
  )
}

export function Loader({ label }: { label?: string }) {
  const { t } = useI18n()
  return (
    <div className="state" role="status" aria-live="polite">
      <div className="loader">
        <svg className="loader__star" viewBox="0 0 64 64" width="56" height="56" aria-hidden>
          <path d="M32 6 39 25 59 25 43 37 49 57 32 45 15 57 21 37 5 25 25 25Z" fill="none" stroke="#e1121a" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
        <span>{label ?? t('loading')}</span>
      </div>
    </div>
  )
}

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  const { t } = useI18n()
  return (
    <div className="state" role="alert">
      <h2 className="display">{t('error_generic')}</h2>
      {message && <p>{message}</p>}
      {onRetry && (
        <button className="btn btn--ghost" onClick={onRetry}>
          {t('retry')}
        </button>
      )}
    </div>
  )
}

export function PageFade({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
    >
      {children}
    </motion.div>
  )
}

export class ErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onError?: (e: Error) => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack)
    this.props.onError?.(error)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
