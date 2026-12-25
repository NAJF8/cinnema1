import { useState } from 'react'
import type { Movie } from '../domain/types'
import { useI18n } from '../i18n'
import { BottomSheet } from './BottomSheet'
import { IconPlay } from './Icons'

/** Trailer: embeds the official video when `trailerId` is known (privacy-enhanced domain), otherwise opens a YouTube search. */
export function TrailerButton({ movie }: { movie: Movie }) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const title = lang === 'ar' ? movie.arabicTitle : movie.title
  if (!movie.trailerId) {
    const q = encodeURIComponent(`${movie.title} official trailer`)
    return (
      <a className="btn btn--ghost trailerbtn" href={`https://www.youtube.com/results?search_query=${q}`} target="_blank" rel="noopener noreferrer">
        <IconPlay width={16} height={16} /> {t('trailer')}
      </a>
    )
  }
  return (
    <>
      <button type="button" className="btn btn--ghost trailerbtn" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <IconPlay width={16} height={16} /> {t('trailer')}
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} label={`${t('trailer')}: ${title}`}>
        <h2 className="sheet__title">{title}</h2>
        <div className="trailerframe">
          {open && <iframe src={`https://www.youtube-nocookie.com/embed/${movie.trailerId}?autoplay=1&rel=0`} title={`${t('trailer')}: ${title}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
        </div>
      </BottomSheet>
    </>
  )
}
