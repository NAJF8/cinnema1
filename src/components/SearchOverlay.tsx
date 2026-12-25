import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useI18n } from '../i18n'
import { movies } from '../data/seed'
import { Art } from './Art'
import { IconSearch, IconX } from './Icons'
import { formatDate, formatDuration } from '../lib/format'
import { genreOptions, matches } from '../lib/search'

/** Header search: an overlay above the page, so opening it never moves the content underneath. */
export function SearchButton() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="bell" onClick={() => setOpen(true)} aria-label={t('search_label')} aria-haspopup="dialog">
        <IconSearch width={20} height={20} />
      </button>
      <SearchOverlay open={open} onClose={() => setOpen(false)} />
    </>
  )
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useI18n()
  const [q, setQ] = useState('')
  const [genre, setGenre] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const genres = useMemo(() => genreOptions(movies), [])
  const list = useMemo(() => movies.filter((m) => matches(m, q) && (!genre || m.genres.includes(genre))), [q, genre])

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const t0 = window.setTimeout(() => input.current?.focus(), 60)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(t0)
      window.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = ''
      prev?.focus?.()
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="sov" role="dialog" aria-modal="true" aria-label={t('search_label')} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
          <div className="sov__bar">
            <form role="search" className="bsearch__box" onSubmit={(e) => { e.preventDefault(); input.current?.blur() }}>
              <IconSearch width={20} height={20} aria-hidden />
              <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_ph')} aria-label={t('search_label')} enterKeyHint="search" autoComplete="off" />
              {q && <button type="button" className="bsearch__x" onClick={() => { setQ(''); input.current?.focus() }} aria-label={t('search_clear')}><IconX width={16} height={16} /></button>}
            </form>
            <button type="button" className="sov__close" onClick={onClose}>{t('close')}</button>
          </div>
          <div className="gchips sov__chips" role="group" aria-label={t('genre')}>
            <button type="button" aria-pressed={!genre} onClick={() => setGenre(null)}>{t('all')}</button>
            {genres.map((g) => <button key={g.key} type="button" aria-pressed={genre === g.key} onClick={() => setGenre(genre === g.key ? null : g.key)}>{lang === 'ar' ? g.ar : g.en}</button>)}
          </div>
          <p className="bsearch__count" role="status" aria-live="polite">{t('results_n', list.length)}</p>
          {list.length === 0 ? (
            <div className="empty">
              <p>{q.trim() ? t('no_results', q.trim()) : t('no_results_filter')}</p>
              <button type="button" className="btn btn--ghost" onClick={() => { setQ(''); setGenre(null) }}>{t('reset_filters')}</button>
            </div>
          ) : (
            <ul className="sov__list">
              {list.map((m) => (
                <li key={m.id}>
                  <Link to={`/movie/${m.id}`} onClick={onClose}>
                    <span className="sov__art"><Art movie={m} variant="poster" /></span>
                    <span className="sov__txt">
                      <b>{lang === 'ar' ? m.arabicTitle : m.title}</b>
                      <small>{(lang === 'ar' ? m.genresAr : m.genres).slice(0, 3).join(' · ')}{m.durationMin > 0 ? ` · ${formatDuration(m.durationMin, lang)}` : ''}</small>
                      <i className={m.status === 'coming_soon' ? 'is-soon' : ''}>{m.status === 'coming_soon' ? `${t('coming_soon')} · ${formatDate(m.releaseDate, lang)}` : t('now_showing')}</i>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
