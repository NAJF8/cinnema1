import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { api } from '../api/repository'
import { useAsync } from '../lib/useAsync'
import { useI18n } from '../i18n'
import { useBooking } from '../state/booking'
import { MAX_SEATS } from '../domain/pricing'
import type { Seat } from '../domain/types'
import { detectCapability } from '../lib/quality'
import { formatDate, formatIQD, formatTime } from '../lib/format'
import { Art } from '../components/Art'
import { Legend, SeatMap2D, useSeatKind } from '../components/SeatMap2D'
import { SummaryBody, TotalRow, sortSeats } from '../components/Summary'
import { ErrorBoundary, ErrorState, Loader } from '../components/Chrome'
import { IconMinus, IconPlus, IconArrow, IconBulb, IconChevron, IconCube, IconEye, IconGrid, IconReset } from '../components/Icons'
import type { CameraCmd } from '../three/HallCanvas'

const HallCanvas = lazy(() => import('../three/HallCanvas'))
const ease = [0.16, 1, 0.3, 1] as const

export type SeatMapData = Awaited<ReturnType<typeof api.getSeatMap>>

/** When the picker runs inside the native app (WebView) selection goes to the host instead of the checkout route. */
export interface EmbedHooks {
  maxSeats?: number
  onSelection: (seats: Seat[]) => void
  onContinue: (seats: Seat[]) => void
}

export default function Seats() {
  const { id = '' } = useParams()
  const res = useAsync(() => api.getSeatMap(id), [id])
  if (res.status === 'loading') return <div className="seats"><Loader label={undefined} /></div>
  if (res.status === 'error') return <div className="seats"><ErrorState onRetry={res.reload} /></div>
  return <SeatsView key={id} data={res.data} />
}

export function SeatsView({ data, embed }: { data: SeatMapData; embed?: EmbedHooks }) {
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const reduce = useReducedMotion()
  const kind = useSeatKind()
  const cap = useMemo(detectCapability, [])
  const { movie, cinema, hall, showtime, seats } = data

  const seatIds = useBooking((s) => s.seatIds)
  const begin = useBooking((s) => s.begin)
  const toggle = useBooking((s) => s.toggle)
  const remove = useBooking((s) => s.remove)
  const startHold = useBooking((s) => s.startHold)
  useEffect(() => begin(showtime.id), [begin, showtime.id])

  const [mode, setMode] = useState<'3d' | 'map'>(cap.preferMap ? 'map' : '3d')
  const [notice, setNotice] = useState<string | null>(cap.preferMap ? t('fallback_notice') : null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [sheet, setSheet] = useState(false)
  const [cmd, setCmd] = useState<CameraCmd>({ type: 'overview', nonce: 0 })
  const [seatView, setSeatView] = useState(false)
  const [lights, setLights] = useState(true)
  const [intro, setIntro] = useState(false)
  const [live, setLive] = useState('')
  const calloutRef = useRef<HTMLDivElement>(null)
  const activeTimer = useRef<number | null>(null)
  const toastTimer = useRef<number | null>(null)
  const [hintShown, setHintShown] = useState(false)
  const [count, setCount] = useState(embed?.maxSeats ? 1 : 1)
  const HOLD = 5 * 60
  const [left, setLeft] = useState(HOLD)

  const byId = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats])
  const selected = useMemo(() => new Set(seatIds.filter((i) => byId.get(i)?.status === 'available')), [seatIds, byId])
  const chosen = useMemo(() => sortSeats([...selected].map((i) => byId.get(i)!)), [selected, byId])
  const total = chosen.reduce((n, s) => n + s.price, 0)

  useEffect(() => {
    if (embed) return
    const iv = window.setInterval(() => setLeft((v) => v - 1), 1000)
    return () => window.clearInterval(iv)
  }, [embed])
  useEffect(() => {
    if (left <= 0 && !embed) {
      begin(showtime.id)
      nav('/', { replace: true })
    }
  }, [left, embed, begin, showtime.id, nav])

  useEffect(() => {
    const tm = window.setTimeout(() => setHintShown(false), 6500)
    const ti = window.setTimeout(() => setIntro(false), 3200)
    return () => (window.clearTimeout(tm), window.clearTimeout(ti))
  }, [])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2200)
  }, [])

  const flashActive = useCallback((id: string | null, sticky = false) => {
    setActiveId(id)
    if (activeTimer.current) window.clearTimeout(activeTimer.current)
    if (id && !sticky) activeTimer.current = window.setTimeout(() => setActiveId(null), 2400)
  }, [])

  const pick = useCallback(
    (seatId: string, pointerType = 'mouse') => {
      const seat = byId.get(seatId)
      if (!seat) return
      flashActive(seatId, pointerType === 'mouse')
      if (seat.status !== 'available') {
        setLive(`${seat.id} — ${t(seat.status)}`)
        return
      }
      if (!embed && !selected.has(seatId) && count > 1 && selected.size === 0) {
        // pick a run of `count` adjacent seats that contains the tapped one
        const row = seats.filter((x) => x.row === seat.row).sort((a, b) => a.col - b.col)
        const idx = row.findIndex((x) => x.id === seatId)
        const ok = (a: number) => a >= 0 && a + count <= row.length && row.slice(a, a + count).every((x, k, arr) => x.status === 'available' && (k === 0 || x.col === arr[k - 1].col + arr[k - 1].span))
        const start = [idx, idx - 1, idx - 2, idx - 3, idx - 4, idx - 5, idx - 6].filter((a) => a <= idx && a + count > idx).find(ok)
        if (start === undefined) {
          showToast(t('not_enough_adjacent'))
          return
        }
        row.slice(start, start + count).forEach((x) => toggle(x.id))
        setLive(`${row.slice(start, start + count).map((x) => x.id).join(', ')} — ${t('selected')}`)
        return
      }
      if (seat.accessible && !selected.has(seatId) && count === 1) showToast(t('accessible_tip'))
      if (!embed && !selected.has(seatId) && selected.size >= count && count < MAX_SEATS) setCount(selected.size + 1)
      const r = embed?.maxSeats && !selected.has(seatId) && selected.size >= embed.maxSeats ? 'limit' : toggle(seatId)
      if (r === 'limit') showToast(t('max_seats', embed?.maxSeats ?? MAX_SEATS))
      else setLive(`${seat.id} — ${r === 'added' ? t('selected') : t('available')}`)
      if (r === 'removed' && seatView) setSeatView(seatView)
    },
    [byId, toggle, flashActive, showToast, t, seatView, embed, selected, count, seats],
  )

  const onHover = useCallback((id: string | null) => {
    if (activeTimer.current) window.clearTimeout(activeTimer.current)
    setActiveId(id)
  }, [])

  const goSeatView = () => {
    const target = activeId && selected.has(activeId) ? activeId : chosen[chosen.length - 1]?.id ?? [...seats].reverse().find((s) => s.status === 'available' && s.row === hall.rows[Math.floor(hall.rows.length * 0.6)].label)?.id
    if (!target) return
    setSeatView(true)
    setCmd({ type: 'seat', seatId: target, nonce: Date.now() })
  }
  const goOverview = () => {
    setSeatView(false)
    setCmd({ type: 'overview', nonce: Date.now() })
  }

  const labels = useMemo(() => ({ screen: t('screen'), exit: t('exit'), entrance: t('entrance') }), [t])
  const activeSeat = activeId ? byId.get(activeId) : null
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    embed?.onSelection(chosen)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen])

  const changeCount = (n: number) => {
    const c = Math.max(1, Math.min(MAX_SEATS, n))
    setCount(c)
    chosen.slice(c).forEach((x) => remove(x.id))
  }
  const mm = `${Math.floor(Math.max(left, 0) / 60)}:${String(Math.max(left, 0) % 60).padStart(2, '0')}`

  const cont = () => {
    if (!chosen.length) return
    if (embed) return embed.onContinue(chosen)
    startHold(10 * 60 * 1000)
    nav('/checkout')
  }

  const summaryData = { movie, cinema, hall, showtime, seats: chosen }
  const ctxTitle = lang === 'ar' ? movie.arabicTitle : movie.title

  return (
    <div className={`seats ${embed ? 'seats--embed' : ''}`}>
      <div className="seats__top">
        <div className="seats__bar">
          {!embed && <button className="backbtn" onClick={() => nav(-1)} aria-label={t('go_back')}><IconArrow className="backbtn__ico" /></button>}
          <span className="seats__thumb" aria-hidden><Art movie={movie} variant="poster" /></span>
          <div className="seats__ctx">
            <strong>{ctxTitle}</strong>
            <span className="num">
              {formatDate(showtime.date, lang)} · {formatTime(showtime.time, lang)} · <i className={`hbadge hbadge--${hall.hallClass}`}>{t(`hall_class_${hall.hallClass}`)}</i>
            </span>
          </div>
          <div className="mode" role="group" aria-label={t('view_label')}>
            <button aria-pressed={mode === '3d'} disabled={!cap.webgl} onClick={() => setMode('3d')}><IconCube width={18} height={18} /><span className="mode__t">{t('view_3d')}</span></button>
            <button aria-pressed={mode === 'map'} onClick={() => { setMode('map'); setSeatView(false) }}><IconGrid width={18} height={18} /><span className="mode__t">{t('view_map')}</span></button>
          </div>
        </div>
      </div>

      {!embed && (
        <div className="seatsctl">
          <span className="seatsctl__label"><span className="seatsctl__t">{t('time_left')}</span> <span className={`holdtime ${left < 60 ? 'is-low' : ''}`} role="timer" aria-label={t('time_left')}>{mm}</span></span>
          <div className="stepper" role="group" aria-label={t('seats_no')}>
            <button onClick={() => changeCount(count - 1)} disabled={count <= 1} aria-label="−"><IconMinus width={18} height={18} /></button>
            <output aria-live="polite" className="num">{count}</output>
            <button onClick={() => changeCount(count + 1)} disabled={count >= MAX_SEATS} aria-label="+"><IconPlus width={18} height={18} /></button>
          </div>
        </div>
      )}

      <div className="seats__body">
        <div className="stage">
          <AnimatePresence mode="wait" initial={false}>
            {mode === '3d' ? (
              <motion.div key="3d" style={{ position: 'absolute', inset: 0 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.35 }} role="img" aria-label={t('canvas_a11y')}>
                <ErrorBoundary
                  fallback={null}
                  onError={() => {
                    setMode('map')
                    setNotice(t('ctx_lost'))
                  }}
                >
                  <Suspense fallback={<Loader label={t('loading_hall')} />}>
                    <HallCanvas
                      seats={seats}
                      movie={movie}
                      selected={selected}
                      activeId={activeId}
                      quality={cap.tier}
                      houseLights={lights}
                      hallClass={hall.hallClass}
                      labels={labels}
                      cmd={cmd}
                      calloutRef={calloutRef}
                      onPick={pick}
                      onHover={onHover}
                      onContextLost={() => {
                        setMode('map')
                        setNotice(t('ctx_lost'))
                      }}
                    />
                  </Suspense>
                </ErrorBoundary>
                <div ref={calloutRef} className="callout" style={{ visibility: 'hidden' }}>
                  <AnimatePresence mode="wait">
                    {activeSeat && (
                      <motion.div key={activeSeat.id} className="callout__in" initial={{ opacity: 0, y: 6, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.22, ease }}>
                        <b className="num">{activeSeat.id} — {kind(activeSeat).split(' (')[0]}</b>
                        <small>{activeSeat.status === 'available' ? (selected.has(activeSeat.id) ? t('selected') + ' · ' : '') + formatIQD(activeSeat.price, lang) : t(activeSeat.status)}</small>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="stage__tools">
                  <button className="tool" onClick={goOverview} aria-label={t('reset_view')} aria-pressed={!seatView && cmd.nonce > 0 ? undefined : undefined}>
                    <IconReset width={18} height={18} />
                    <span className="sr-only">{t('reset_view')}</span>
                  </button>
                  <button className="tool" onClick={() => setLights((v) => !v)} aria-pressed={!lights}>
                    <IconBulb width={18} height={18} />
                    <span className="sr-only">{lights ? t('lights_off') : t('lights_on')}</span>
                  </button>
                  <button className="tool" onClick={seatView ? goOverview : goSeatView} aria-pressed={seatView}>
                    <IconEye width={18} height={18} />
                    <span className="sr-only">{seatView ? t('overview') : t('seat_view')}</span>
                  </button>
                </div>
                <AnimatePresence>
                  {intro && (
                    <motion.div className="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.7, ease }} aria-hidden>
                      <h2 className="display">{t('intro_title')}</h2>
                      <p>{t('intro_sub')}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
                <AnimatePresence>
                  {seatView && (
                    <motion.div key="sv" className="stage__hint stage__hint--top" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.9, duration: 0.5 }}>
                      <span className="pill">{t('seat_hint')}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
                <AnimatePresence>
                  {hintShown && !seatView && !intro && (
                    <motion.div className="stage__hint" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 1.2, duration: 0.5 }}>
                      <span>{touch ? t('gesture_hint') : t('gesture_hint_desktop')}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.div key="map" style={{ position: 'absolute', inset: 0 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.3 }}>
                <SeatMap2D seats={seats} selected={selected} onToggle={(s) => pick(s.id, 'keyboard')} onActive={() => undefined} screenLabel={t('screen')} entranceLabel={t('entrance')} />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="stage__status" aria-hidden={!notice && !toast}>
            <AnimatePresence>
              {(toast || notice) && (
                <motion.div key={toast ?? notice} className="toast" style={toast ? undefined : { background: 'var(--ink-3)', color: 'var(--paper)', border: '1px solid var(--line-strong)', fontWeight: 500 }} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onAnimationComplete={() => { if (notice && !toast) window.setTimeout(() => setNotice(null), 5000) }}>
                  {toast ?? notice}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <p className="sr-only" role="status" aria-live="polite">{live}</p>
        </div>

        {mode === '3d' && (
          <div className="minimap" aria-label={t('mini_map')}>
            <SeatMap2D compact seats={seats} selected={selected} onToggle={(s) => pick(s.id, 'touch')} onActive={() => undefined} screenLabel={t('screen')} entranceLabel={t('entrance')} />
          </div>
        )}

        <aside className="side" aria-label={t('summary')}>
          <div className="sum">
            <SummaryBody data={summaryData} onRemove={remove} />
            <div className="sum__foot">
              <TotalRow seats={chosen} />
              <button className="btn btn--red" disabled={!chosen.length} onClick={cont}>
                {chosen.length ? t('continue') : t('pick_seat_first')} {chosen.length > 0 && <IconArrow className="arrow" />}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <Legend />

      <div className="mobile-dock">
        <div className="dock__row">
          <button className="dock__sum" onClick={() => setSheet(true)} aria-haspopup="dialog" aria-label={t('show_summary')}>
            <b>{t('seats_selected_n', chosen.length)} <IconChevron width={16} height={16} /></b>
            <span>{chosen.length ? <><span className="num">{chosen.map((s) => s.id).join(', ')}</span> · <strong className="num">{formatIQD(total, lang)}</strong></> : t('pick_seat_first')}</span>
          </button>
          <button className="btn btn--red" disabled={!chosen.length} onClick={cont}>
            {t('continue')} <IconArrow className="arrow" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {sheet && (
          <>
            <motion.div className="sheet-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
            <motion.div
              className="sheet"
              role="dialog"
              aria-modal="true"
              aria-label={t('summary')}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: reduce ? 0 : 0.5, ease }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => { if (info.offset.y > 90 || info.velocity.y > 500) setSheet(false) }}
            >
              <div className="sheet__grab" onClick={() => setSheet(false)} aria-label={t('hide_summary')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSheet(false)} />
              <div className="sum">
                <SummaryBody data={summaryData} onRemove={remove} />
                <div className="sum__foot">
                  <TotalRow seats={chosen} />
                  <button className="btn btn--red" disabled={!chosen.length} onClick={cont}>{t('continue')} <IconArrow className="arrow" /></button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

export type { Seat }
