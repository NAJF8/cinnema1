import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { useI18n } from '../i18n'
import { MovieCard } from '../components/MovieCard'
import { ErrorState, Footer, PageFade } from '../components/Chrome'

export default function Movies() {
  const { t } = useI18n()
  const res = useAsync(() => api.listMovies(), [])
  const [tab, setTab] = useState<'now_showing' | 'coming_soon'>('now_showing')
  if (res.status === 'error') return <ErrorState onRetry={res.reload} />
  const list = res.status === 'ready' ? res.data.filter((m) => m.status === tab) : []
  return (
    <PageFade>
      <div className="container page">
        <h1 className="display page__title">{t('nav_movies')}</h1>
        <div className="tabs" role="tablist" aria-label={t('nav_movies')}>
          {(['now_showing', 'coming_soon'] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
              {t(k)}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={tab} className="grid-movies" role="tabpanel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {res.status === 'loading'
              ? Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '2/3' }} />)
              : list.map((m, i) => <MovieCard key={m.id} movie={m} index={i} />)}
          </motion.div>
        </AnimatePresence>
      </div>
      <Footer />
    </PageFade>
  )
}
