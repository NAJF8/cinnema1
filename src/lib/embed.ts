import type { Cinema, Hall, HallClass, Movie, RowSpec, Seat, Showtime } from '../domain/types'
import { buildSeats } from '../domain/seats'
import { seatPrice } from '../domain/pricing'
import type { SeatMapData } from '../pages/Seats'

/**
 * Contract between the native app and the 3D seat picker.
 *
 * host → picker   { type: 'cinema:init', payload: EmbedConfig }
 * picker → host   { type: 'cinema:ready' }
 *                 { type: 'cinema:selection', seats: [...], total }
 *                 { type: 'cinema:continue',  seats: [...], total }
 *
 * Transports (all used if present): ReactNativeWebView.postMessage, iOS
 * webkit.messageHandlers.cinemaBridge, Android CinemaBridge.postMessage,
 * window.parent.postMessage (iframe / Flutter web).
 */
export interface EmbedConfig {
  lang?: 'ar' | 'en'
  maxSeats?: number
  movie: { title: string; arabicTitle?: string; hue?: number; accentHue?: number }
  cinemaName?: string
  hall: {
    name: string
    hallClass?: HallClass
    aisleAfter: number
    /** Row letters, seat tier and counts; same shape the backend sends for a hall. */
    rows: RowSpec[]
  }
  /** Seat ids already taken, e.g. ["F8","F9"]. */
  reserved?: string[]
  /** Price per tier in IQD; defaults to the built-in price table. */
  prices?: Partial<Record<'standard' | 'premium' | 'couple', number>>
  date?: string // YYYY-MM-DD
  time?: string // HH:mm
}

export function buildFromConfig(cfg: EmbedConfig): SeatMapData {
  const hallClass = cfg.hall.hallClass ?? 'regular'
  const hall: Hall = { id: 'embed-hall', cinemaId: 'embed-cinema', name: cfg.hall.name, nameAr: cfg.hall.name, hallClass, rows: cfg.hall.rows, aisleAfter: cfg.hall.aisleAfter }
  const cinema: Cinema = { id: 'embed-cinema', name: cfg.cinemaName ?? '', nameAr: cfg.cinemaName ?? '', city: '', cityAr: '', address: '', addressAr: '', hallIds: [hall.id] }
  const movie: Movie = {
    id: 'embed-movie', title: cfg.movie.title, arabicTitle: cfg.movie.arabicTitle ?? cfg.movie.title, tagline: '', taglineAr: '', synopsis: '', synopsisAr: '',
    genres: [], genresAr: [], durationMin: 0, rating: '', score: 0, releaseDate: '', status: 'now_showing',
    art: { hue: cfg.movie.hue ?? 18, accentHue: cfg.movie.accentHue ?? 38, motif: 'arch' }, director: '', language: '', languageAr: '',
  }
  const today = new Date().toISOString().slice(0, 10)
  const showtime: Showtime = { id: 'embed-showtime', movieId: movie.id, cinemaId: cinema.id, hallId: hall.id, date: cfg.date ?? today, time: cfg.time ?? '21:30' }
  const seats: Seat[] = buildSeats(hall, new Set(cfg.reserved ?? [])).map((s) => ({ ...s, price: cfg.prices?.[s.type] ?? seatPrice(s.type, hallClass) }))
  return { showtime, hall, cinema, movie, seats }
}

type AnyWin = Window & {
  ReactNativeWebView?: { postMessage: (m: string) => void }
  webkit?: { messageHandlers?: { cinemaBridge?: { postMessage: (m: unknown) => void } } }
  CinemaBridge?: { postMessage: (m: string) => void }
}

export function postToHost(msg: Record<string, unknown>) {
  const w = window as AnyWin
  const json = JSON.stringify(msg)
  try { w.ReactNativeWebView?.postMessage(json) } catch { /* ignore */ }
  try { w.webkit?.messageHandlers?.cinemaBridge?.postMessage(msg) } catch { /* ignore */ }
  try { w.CinemaBridge?.postMessage(json) } catch { /* ignore */ }
  if (window.parent !== window) window.parent.postMessage(msg, '*')
}
