import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api/repository'
import { useI18n } from '../i18n'
import { buildFromConfig, postToHost, type EmbedConfig } from '../lib/embed'
import { SeatsView, type EmbedHooks, type SeatMapData } from './Seats'
import { ErrorState, Loader } from '../components/Chrome'
import type { Seat } from '../domain/types'

const brief = (seats: Seat[]) => ({ seats: seats.map((s) => ({ id: s.id, row: s.row, number: s.number, type: s.type, price: s.price })), total: seats.reduce((n, s) => n + s.price, 0) })

/**
 * Seat picker only, for the native app's WebView.
 *   /embed/seats                      waits for `cinema:init` from the host (or window.CinemaSeats.init(cfg))
 *   /embed/seats?showtime=<id>        loads a showtime from the repository (demo / real API)
 */
export default function EmbedSeats() {
  const [sp] = useSearchParams()
  const { setLang } = useI18n()
  const [data, setData] = useState<SeatMapData | null>(null)
  const [max, setMax] = useState<number | undefined>()
  const [error, setError] = useState(false)
  const showtime = sp.get('showtime')
  const qlang = sp.get('lang')

  useEffect(() => {
    document.documentElement.classList.add('embed')
    if (qlang === 'ar' || qlang === 'en') setLang(qlang)
    const init = (cfg: EmbedConfig) => {
      try {
        if (cfg.lang) setLang(cfg.lang)
        setMax(cfg.maxSeats)
        setData(buildFromConfig(cfg))
      } catch (e) {
        console.error(e)
        setError(true)
      }
    }
    const onMsg = (e: MessageEvent) => {
      let m = e.data
      if (typeof m === 'string') {
        try { m = JSON.parse(m) } catch { return }
      }
      if (m?.type === 'cinema:init' && m.payload) init(m.payload as EmbedConfig)
    }
    window.addEventListener('message', onMsg)
    document.addEventListener('message', onMsg as EventListener) // Android RN WebView
    ;(window as unknown as { CinemaSeats: { init: (c: EmbedConfig) => void } }).CinemaSeats = { init }
    postToHost({ type: 'cinema:ready' })
    if (showtime) api.getSeatMap(showtime).then(setData, () => setError(true))
    return () => {
      document.documentElement.classList.remove('embed')
      window.removeEventListener('message', onMsg)
      document.removeEventListener('message', onMsg as EventListener)
    }
  }, [showtime, qlang, setLang])

  const hooks = useMemo<EmbedHooks>(
    () => ({
      maxSeats: max,
      onSelection: (seats) => postToHost({ type: 'cinema:selection', ...brief(seats) }),
      onContinue: (seats) => postToHost({ type: 'cinema:continue', ...brief(seats) }),
    }),
    [max],
  )

  if (error) return <div className="seats"><ErrorState /></div>
  if (!data) return <div className="seats"><Loader /></div>
  return <SeatsView data={data} embed={hooks} />
}
