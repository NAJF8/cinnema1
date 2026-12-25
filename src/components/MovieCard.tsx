import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { Movie } from '../domain/types'
import { Art } from './Art'
import { useI18n } from '../i18n'
import { formatDuration } from '../lib/format'
import { FavButton } from './FavButton'

export function MovieCard({ movie, index = 0 }: { movie: Movie; index?: number }) {
  const { lang, t } = useI18n()
  const soon = movie.status === 'coming_soon'
  const primary = lang === 'ar' ? movie.arabicTitle : movie.title
  const alt = lang === 'ar' ? movie.title : movie.arabicTitle
  const genres = (lang === 'ar' ? movie.genresAr : movie.genres).join(' · ')
  return (
    <motion.div
      style={{ position: 'relative' }}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.7, delay: Math.min(index, 6) * 0.06, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link to={`/movie/${movie.id}`} className={`mcard ${soon ? 'is-soon' : ''}`} aria-label={`${primary} — ${alt}`}>
        <div className="mcard__poster">
          <Art movie={movie} variant="poster" />
          <span className="mcard__badge chip chip--solid">{soon ? t('coming_soon') : movie.score > 0 ? `★ ${movie.score.toFixed(1)}` : t('now_showing')}</span>
          <span className="mcard__over">
            <strong>{alt}</strong>
          </span>
        </div>
        <div className="mcard__info">
          <h3 className="mcard__title">{primary}</h3>
          <p className="mcard__alt">
            {genres} · {soon ? t('coming_soon') : formatDuration(movie.durationMin, lang)}
          </p>
        </div>
      </Link>
      <FavButton movieId={movie.id} title={primary} />
    </motion.div>
  )
}
