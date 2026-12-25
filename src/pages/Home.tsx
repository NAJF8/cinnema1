import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { cinemaName } from '../lib/names'
import { useI18n } from '../i18n'
import { Art } from '../components/Art'
import { MovieCard } from '../components/MovieCard'
import { Reveal } from '../components/Reveal'
import { ErrorState, Footer, PageFade } from '../components/Chrome'
import { IconArrow } from '../components/Icons'
import { formatDate, formatDuration } from '../lib/format'
import { cinemas, halls } from '../data/seed'

const ease = [0.16, 1, 0.3, 1] as const

export default function Home() {
  const { t, lang } = useI18n()
  const res = useAsync(() => api.listMovies(), [])
  const heroRef = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '14%'])
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1.04, 1.16])

  if (res.status === 'error') return <ErrorState onRetry={res.reload} />
  const movies = res.status === 'ready' ? res.data : []
  const now = movies.filter((m) => m.status === 'now_showing')
  const soon = movies.filter((m) => m.status === 'coming_soon')
  const hero = now[0]

  return (
    <PageFade>
      <section className="hero" ref={heroRef} aria-label={t('hero_kicker')}>
        {hero ? (
          <>
            <motion.div className="hero__bg" style={{ y, scale }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4, ease }}>
              <Art movie={hero} variant="backdrop" />
            </motion.div>
            <div className="hero__shade" />
            <div className="container hero__in">
              <div className="hero__copy">
                <motion.span className="eyebrow hero__kicker" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, duration: 0.7, ease }}>
                  {t('hero_kicker')}
                </motion.span>
                <Reveal text={lang === 'ar' ? hero.arabicTitle : hero.title} className="display hero__title" delay={0.25} />
                <motion.p className="hero__sub-title display" style={{ fontSize: 22 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.8 }}>
                  {lang === 'ar' ? hero.title : hero.arabicTitle}
                </motion.p>
                <motion.div className="meta" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.95, duration: 0.8, ease }}>
                  <span className="rating">{hero.rating}</span>
                  <i className="dot" />
                  <span>{(lang === 'ar' ? hero.genresAr : hero.genres).join(' · ')}</span>
                  <i className="dot" />
                  <span className="num">{formatDuration(hero.durationMin, lang)}</span>
                  <i className="dot" />
                  <span>★ {hero.score.toFixed(1)}</span>
                  <i className="dot" />
                  <span>{formatDate(hero.releaseDate, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </motion.div>
                <motion.p className="hero__sub" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.8, ease }}>
                  {lang === 'ar' ? hero.taglineAr : hero.tagline}
                </motion.p>
                <motion.div className="hero__actions" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.15, duration: 0.8, ease }}>
                  <Link to={`/movie/${hero.id}`} className="btn btn--red">
                    {t('hero_cta')} <IconArrow className="arrow" />
                  </Link>
                  <Link to={`/movie/${hero.id}`} className="btn btn--ghost">{t('hero_secondary')}</Link>
                </motion.div>
              </div>
              <motion.div className="hero__poster" initial={{ opacity: 0, x: 60, rotate: 2 }} animate={{ opacity: 1, x: 0, rotate: 0 }} transition={{ delay: 0.5, duration: 1.2, ease }}>
                <Art movie={hero} variant="poster" />
              </motion.div>
            </div>
          </>
        ) : (
          <div className="container hero__in" aria-busy="true">
            <div className="skeleton" style={{ height: 120, maxWidth: 520 }} />
          </div>
        )}
      </section>

      <div className="perf" aria-hidden />
      <section className="section container" aria-labelledby="now-h">
        <div className="section__head">
          <h2 id="now-h" className="display section__title">{t('now_showing')}</h2>
          <Link to="/movies" className="link-arrow">{t('see_all')} <IconArrow width={18} height={18} /></Link>
        </div>
        <div className="rail">
          {res.status === 'loading'
            ? Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '2/3' }} />)
            : now.map((m, i) => <MovieCard key={m.id} movie={m} index={i} />)}
        </div>
      </section>

      <section className="section container" aria-labelledby="story-h" style={{ paddingBlock: 'clamp(40px,6vw,80px)' }}>
        <div className="story">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 0.9, ease }}>
            <span className="eyebrow">{t('view_3d')}</span>
            <h2 id="story-h" className="display" style={{ marginTop: 14 }}>{t('story_title')}</h2>
            <p>{t('story_body')}</p>
          </motion.div>
          <motion.div className="story__fig" aria-hidden initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 1, ease }}>
            <HallTeaser />
          </motion.div>
        </div>
      </section>

      {soon.length > 0 && (
        <section className="section container" aria-labelledby="soon-h" style={{ paddingTop: 20 }}>
          <div className="section__head">
            <h2 id="soon-h" className="display section__title">{t('coming_soon')}</h2>
          </div>
          <div className="rail">
            {soon.map((m, i) => <MovieCard key={m.id} movie={m} index={i} />)}
          </div>
        </section>
      )}

      <section className="section container" aria-labelledby="cin-h" style={{ paddingTop: 20 }}>
        <div className="section__head">
          <h2 id="cin-h" className="display section__title">{t('cin_title')}</h2>
        </div>
        <ul className="cin-list">
          {cinemas.map((c) => (
            <li key={c.id}>
              <h3 className="display" style={{ fontWeight: lang === 'ar' ? 700 : 400 }}>{cinemaName(c, lang)}</h3>
              <p>{lang === 'ar' ? c.addressAr : c.address}</p>
              <div className="halls">
                {halls.filter((h) => h.cinemaId === c.id).map((h) => (
                  <span key={h.id} className="chip">{lang === 'ar' ? h.nameAr : h.name}</span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Footer />
    </PageFade>
  )
}

/** Static perspective hall used as illustration (no WebGL on the landing page). */
function HallTeaser() {
  const rows = 7
  const lit = new Set(['3-4', '3-5', '4-9', '5-2'])
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="scr" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2ece4" stopOpacity=".9" />
          <stop offset="1" stopColor="#f2ece4" stopOpacity=".05" />
        </linearGradient>
      </defs>
      <path d="M90 34h220l14 36H76z" fill="url(#scr)" />
      {Array.from({ length: rows }, (_, r) => {
        const t = (r + 1) / rows
        const y = 96 + t * t * 170
        const sz = 8 + t * 20
        const n = 9 + r
        const total = n * (sz + 4)
        return Array.from({ length: n }, (_, c) => {
          const on = lit.has(`${r}-${c}`)
          const x = 200 - total / 2 + c * (sz + 4)
          return <rect key={`${r}-${c}`} x={x} y={y} width={sz} height={sz * 0.8} rx={sz * 0.22} fill={on ? '#e5423f' : '#4a433e'} stroke={on ? '#ff8582' : '#6b635b'} strokeWidth=".8" />
        })
      })}
    </svg>
  )
}
