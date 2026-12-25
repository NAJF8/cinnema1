import { useFavorites } from '../state/favorites'
import { useI18n } from '../i18n'
import { IconHeart } from './Icons'

/** Heart toggle for the watchlist. Sibling of (never inside) a link. */
export function FavButton({ movieId, title, className = '' }: { movieId: string; title: string; className?: string }) {
  const { t } = useI18n()
  const on = useFavorites((s) => s.ids.includes(movieId))
  const toggle = useFavorites((s) => s.toggle)
  return (
    <button type="button" className={`favbtn ${on ? 'is-on' : ''} ${className}`} aria-pressed={on} aria-label={`${on ? t('fav_remove') : t('fav_add')}: ${title}`} onClick={() => toggle(movieId)}>
      <IconHeart width={20} height={20} filled={on} />
    </button>
  )
}
