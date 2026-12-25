import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { useI18n } from '../i18n'
import { useFavorites } from '../state/favorites'
import { MovieCard } from '../components/MovieCard'
import { Dialog } from '../components/BottomSheet'
import { useBookFlow } from '../components/BookFlow'
import { ErrorState, Footer, Loader, PageFade } from '../components/Chrome'
import { formatDate } from '../lib/format'
import type { Movie } from '../domain/types'

type Sort = 'added' | 'az' | 'release'

export default function Favorites() {
  const { t, lang } = useI18n()
  const ids = useFavorites((s) => s.ids)
  const clear = useFavorites((s) => s.clear)
  const res = useAsync(() => api.listMovies(), [])
  const [sort, setSort] = useState<Sort>('added')
  const [confirm, setConfirm] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const flow = useBookFlow()

  const movies = useMemo(() => {
    if (res.status !== 'ready') return [] as Movie[]
    const list = ids.map((id) => res.data.find((m) => m.id === id)).filter((m): m is Movie => !!m)
    const name = (m: Movie) => (lang === 'ar' ? m.arabicTitle : m.title)
    if (sort === 'az') list.sort((a, b) => name(a).localeCompare(name(b), lang))
    if (sort === 'release') list.sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
    return list
  }, [res, ids, sort, lang])

  if (res.status === 'loading') return <Loader />
  if (res.status === 'error') return <ErrorState onRetry={res.reload} />
  const now = movies.filter((m) => m.status === 'now_showing')
  const soon = movies.filter((m) => m.status === 'coming_soon')

  const share = async () => {
    const text = `${t('fav_title')}:\n` + movies.map((m) => `• ${lang === 'ar' ? m.arabicTitle : m.title}`).join('\n')
    try {
      if (navigator.share) await navigator.share({ title: t('fav_title'), text })
      else {
        await navigator.clipboard.writeText(text)
        setMsg(t('fav_copied'))
      }
    } catch {
      /* user cancelled */
    }
  }
  const grid = (list: Movie[], bookable: boolean) => (
    <div className="favgrid">
      {list.map((m, i) => (
        <div key={m.id} className="favitem">
          <MovieCard movie={m} index={i} />
          {bookable ? <button type="button" className="btn btn--red favitem__btn" onClick={() => flow.open(m)}>{t('showtimes_btn')}</button> : <p className="favitem__date num">{formatDate(m.releaseDate, lang)}</p>}
        </div>
      ))}
    </div>
  )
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
          <>
            <div className="favbar">
              <span className="favbar__n">{t('results_n', movies.length)}</span>
              <label className="bsort">
                <span className="sr-only">{t('sort')}</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  <option value="added">{t('fav_sort_added')}</option>
                  <option value="az">{t('sort_az')}</option>
                  <option value="release">{t('fav_sort_release')}</option>
                </select>
              </label>
              <button type="button" className="btn btn--ghost favbar__btn" onClick={share}>{t('fav_share')}</button>
              <button type="button" className="btn btn--ghost favbar__btn" onClick={() => setConfirm(true)}>{t('fav_clear')}</button>
            </div>
            <p className="sr-only" role="status" aria-live="polite">{msg}</p>
            {msg && <p className="accsec__ok">{msg}</p>}
            {now.length > 0 && <><h2 className="favh">{t('now_showing')}</h2>{grid(now, true)}</>}
            {soon.length > 0 && <><h2 className="favh">{t('coming_soon')}</h2>{grid(soon, false)}</>}
          </>
        )}
      </div>
      {flow.node}
      <Dialog open={confirm} title={t('fav_clear')} onClose={() => setConfirm(false)} actions={<><button className="dlg-btn" onClick={() => setConfirm(false)}>{t('cancel')}</button><button className="dlg-btn dlg-btn--fill" onClick={() => { clear(); setConfirm(false) }}>{t('fav_clear_yes')}</button></>}>
        {t('fav_clear_body')}
      </Dialog>
      <Footer />
    </PageFade>
  )
}
