import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, Link } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { ErrorBoundary, Header } from './components/Chrome'
import { TabBar } from './components/AppChrome'
import { ReminderWatcher } from './components/Notifications'
import Browse from './pages/Browse'
import Cinemas from './pages/Cinemas'
import CinemaDetail from './pages/CinemaDetail'
import Settings from './pages/Settings'
import Extras from './pages/Extras'
import Account from './pages/Account'
import MovieDetail from './pages/MovieDetail'
import Seats from './pages/Seats'
import Checkout from './pages/Checkout'
import TicketPage from './pages/Ticket'
import MyTickets from './pages/MyTickets'
import Favorites from './pages/Favorites'
import EmbedSeats from './pages/Embed'
import { useI18n } from './i18n'

function NotFound() {
  const { t } = useI18n()
  return (
    <div className="state">
      <h2 className="display">{t('not_found')}</h2>
      <p>{t('not_found_d')}</p>
      <Link className="btn btn--ghost" to="/">{t('home')}</Link>
    </div>
  )
}

function AppError() {
  const { t } = useI18n()
  return (
    <div className="state" role="alert">
      <h2 className="display">{t('error_generic')}</h2>
      <a className="btn btn--ghost" href="/">{t('home')}</a>
    </div>
  )
}

export default function App() {
  const loc = useLocation()
  const { t } = useI18n()
  useEffect(() => {
    if (!loc.pathname.includes('/seats')) window.scrollTo(0, 0)
  }, [loc.pathname])
  return (
    <MotionConfig reducedMotion="user">
      <ReminderWatcher />
      <a href="#main" className="skip">{t('skip')}</a>
      <div className="grain" aria-hidden />
      <motion.div key={loc.pathname} className="route-line" aria-hidden initial={{ scaleX: 0, opacity: 1 }} animate={{ scaleX: 1, opacity: 0 }} transition={{ scaleX: { duration: 0.7, ease: [0.16, 1, 0.3, 1] }, opacity: { delay: 0.55, duration: 0.3 } }} />
      <div className="shell">
        {!loc.pathname.startsWith('/embed') && <Header />}
        <main id="main">
          <ErrorBoundary fallback={<AppError />} key={loc.pathname}>
          <AnimatePresence mode="wait" initial={false}>
            <Routes location={loc} key={loc.pathname}>
              <Route path="/" element={<Browse />} />
              <Route path="/movies" element={<Navigate to="/" replace />} />
              <Route path="/cinemas" element={<Cinemas />} />
              <Route path="/cinemas/:id" element={<CinemaDetail />} />
              <Route path="/extras" element={<Extras />} />
              <Route path="/account" element={<Account />} />
              <Route path="/movie/:id" element={<MovieDetail />} />
              <Route path="/showtime/:id/seats" element={<Seats />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/ticket/:id" element={<TicketPage />} />
              <Route path="/tickets" element={<MyTickets />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/embed/seats" element={<EmbedSeats />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AnimatePresence>
          </ErrorBoundary>
        </main>
        {!loc.pathname.startsWith('/embed') && <TabBar />}
      </div>
    </MotionConfig>
  )
}
