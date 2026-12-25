import { Link } from 'react-router-dom'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { useI18n } from '../i18n'
import { useFavorites } from '../state/favorites'
import { MovieCard } from '../components/MovieCard'
import { ErrorState, Footer, Loader, PageFade } from '../components/Chrome'

export default function Favorites() {
  const { t } = useI18n()
  const ids = useFavorites((s) => s.ids)
  const res = useAsync(() => api.listMovies(), [])
  if (res.status === 'loading') return <Loader />
  if (res.status === 'error') return <ErrorState onRetry={res.reload} />
  const movies = ids.map((id) => res.data.find((m) => m.id === id)).filter((m): m is NonNullable<typeof m> => !!m)
  return (
    <PageFade>
      <div className="container favpage">
        <h1 className="display">{t('fav_title')}</h1>
        {movies.length === 0 ? (
          <div className="empty">
            <p>{t('fav_empty')}</p>
            <Link className="btn btn--ghost" to="/">{t('browse_movies')}</Link>
          </div>
        ) : (
          <div className="favgrid">{movies.map((m, i) => <MovieCard key={m.id} movie={m} index={i} />)}</div>
        )}
      </div>
      <Footer />
    </PageFade>
  )
}
