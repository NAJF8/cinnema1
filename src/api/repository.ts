import { extraById } from '../data/extras'
import type { Booking, Cinema, Hall, Movie, PaymentMethod, Seat, Showtime } from '../domain/types'
import { cinemas, halls, movies } from '../data/seed'
import { buildSeats, demoReserved } from '../domain/seats'
import { hashString } from '../lib/rng'
import { toISODate } from '../lib/format'

/**
 * The only surface components talk to. Swap `mockRepository` for an HTTP
 * implementation (and the same interface powers an admin dashboard:
 * CRUD on movies, cinemas, halls, showtimes, pricing, bookings).
 */
export interface CinemaRepository {
  listMovies(): Promise<Movie[]>
  getMovie(id: string): Promise<Movie | undefined>
  listCinemas(): Promise<Cinema[]>
  getHall(id: string): Promise<Hall | undefined>
  listShowtimes(q: { movieId?: string; cinemaId?: string; date?: string }): Promise<Showtime[]>
  getShowtime(id: string): Promise<Showtime | undefined>
  getSeatMap(showtimeId: string): Promise<{ showtime: Showtime; hall: Hall; cinema: Cinema; movie: Movie; seats: Seat[] }>
  createBooking(input: CreateBookingInput): Promise<Booking>
  getBooking(id: string): Promise<Booking | undefined>
  listBookings(): Promise<Booking[]>
}

export interface CreateBookingInput {
  showtimeId: string
  seatIds: string[]
  paymentMethod: PaymentMethod
  customerName: string
  phone: string
  extras?: { id: string; qty: number }[]
  /** Voucher credit in IQD (demo: validated client-side). */
  credit?: number
}

export class SeatConflictError extends Error {
  constructor(public seatIds: string[]) {
    super('seat_conflict')
    this.name = 'SeatConflictError'
  }
}

const TIMES = ['12:30', '15:30', '18:30', '21:30']
const DAYS_AHEAD = 7
const LATENCY = 280

const wait = (ms = LATENCY) => new Promise<void>((r) => setTimeout(r, ms))

// ---- local persistence (stand-in for a database) --------------------------
const BOOKINGS_KEY = 'cinema-iraq.bookings.v1'
const USER_KEY = 'cinema-iraq.user.v1'

function readBookings(): Booking[] {
  try {
    return JSON.parse(localStorage.getItem(BOOKINGS_KEY) ?? '[]') as Booking[]
  } catch {
    return []
  }
}
function writeBookings(b: Booking[]) {
  try {
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(b))
  } catch {
    /* storage full or blocked: bookings stay in memory only */
    memory = b
  }
}
let memory: Booking[] | null = null
const bookings = () => memory ?? readBookings()

function userId(): string {
  try {
    let id = localStorage.getItem(USER_KEY)
    if (!id) {
      id = 'u_' + Math.random().toString(36).slice(2, 10)
      localStorage.setItem(USER_KEY, id)
    }
    return id
  } catch {
    return 'u_guest'
  }
}

function bookingId(): string {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]
  return `CI-${s}`
}

// ---- showtimes -------------------------------------------------------------
/** Each venue shows the two headline titles plus roughly two thirds of the rest, so lineups overlap but differ. */
const inLineup = (movieId: string, cinemaId: string) => {
  const nowIds = movies.filter((m) => m.status === 'now_showing').map((m) => m.id)
  if (cinemaId === cinemas[0].id || nowIds.indexOf(movieId) < 2) return true
  return hashString(`lineup|${movieId}|${cinemaId}`) % 3 !== 0
}

function buildShowtimes(): Showtime[] {
  const out: Showtime[] = []
  const today = new Date()
  const nowMovies = movies.filter((m) => m.status === 'now_showing')
  for (let d = 0; d < DAYS_AHEAD; d++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d)
    const iso = toISODate(date)
    for (const movie of nowMovies) {
      for (const cinema of cinemas) {
        if (!inLineup(movie.id, cinema.id)) continue
        // Not every movie plays every slot in every cinema.
        TIMES.forEach((time, ti) => {
          const h = hashString(`${movie.id}|${cinema.id}|${iso}|${time}`)
          if (h % 5 === 0 && cinema.id !== cinemas[0].id) return
          if ((h >>> 3) % 7 === 0 && ti !== 3) return
          // Premium-format titles take the MAX / IMAX screens where a venue has them (evening slots).
          const premium = movie.formats?.flatMap((f) => cinema.hallIds.filter((id) => id.endsWith(`-${f}`))) ?? []
          // Everything else plays the standard-format halls, so IMAX / MAX screens only carry their own titles.
          const standard = cinema.hallIds.filter((id) => !id.endsWith('-imax') && !id.endsWith('-max'))
          const hallId = premium.length && ti >= 2 && (h >>> 7) % 3 !== 0 ? premium[(h >>> 5) % premium.length] : standard[(h >>> 5) % standard.length]
          out.push({
            id: `${movie.id}_${cinema.id.replace('cinema-', '')}_${iso}_${time.replace(':', '')}`,
            movieId: movie.id,
            cinemaId: cinema.id,
            hallId,
            date: iso,
            time,
          })
        })
      }
    }
  }
  return out
}

let showtimeCache: Showtime[] | null = null
const allShowtimes = () => (showtimeCache ??= buildShowtimes())

export const mockRepository: CinemaRepository = {
  async listMovies() {
    await wait(180)
    return movies
  },
  async getMovie(id) {
    await wait(120)
    return movies.find((m) => m.id === id)
  },
  async listCinemas() {
    return cinemas
  },
  async getHall(id) {
    return halls.find((h) => h.id === id)
  },
  async listShowtimes({ movieId, cinemaId, date }) {
    await wait(160)
    return allShowtimes().filter(
      (s) => (!movieId || s.movieId === movieId) && (!cinemaId || s.cinemaId === cinemaId) && (!date || s.date === date),
    )
  },
  async getShowtime(id) {
    return allShowtimes().find((s) => s.id === id)
  },
  async getSeatMap(showtimeId) {
    await wait()
    const showtime = allShowtimes().find((s) => s.id === showtimeId)
    if (!showtime) throw new Error('showtime_not_found')
    const hall = halls.find((h) => h.id === showtime.hallId)!
    const cinema = cinemas.find((c) => c.id === showtime.cinemaId)!
    const movie = movies.find((m) => m.id === showtime.movieId)!
    const reserved = demoReserved(hall, showtime.id)
    for (const b of bookings()) {
      if (b.showtimeId === showtimeId && b.status === 'confirmed') b.seats.forEach((s) => reserved.add(s.id))
    }
    return { showtime, hall, cinema, movie, seats: buildSeats(hall, reserved) }
  },
  async createBooking(input) {
    await wait(1100)
    const { showtime, seats } = await mockRepository.getSeatMap(input.showtimeId)
    const chosen = input.seatIds.map((id) => seats.find((s) => s.id === id))
    const bad = input.seatIds.filter((_id, i) => !chosen[i] || chosen[i]!.status !== 'available')
    if (bad.length) throw new SeatConflictError(bad)
    const extras = (input.extras ?? []).flatMap((x) => { const e = extraById(x.id); return e && x.qty > 0 ? [{ id: e.id, qty: Math.min(10, Math.floor(x.qty)), price: e.price }] : [] })
    const gross = chosen.reduce((n, s) => n + s!.price, 0) + extras.reduce((n, x) => n + x.price * x.qty, 0)
    const discount = Math.min(gross, Math.max(0, Math.floor(input.credit ?? 0)))
    const booking: Booking = {
      id: bookingId(),
      userId: userId(),
      showtimeId: showtime.id,
      seats: chosen.map((s) => ({ id: s!.id, type: s!.type, price: s!.price })),
      ...(extras.length ? { extras } : {}),
      ...(discount ? { discount } : {}),
      total: gross - discount,
      status: 'confirmed',
      paymentMethod: input.paymentMethod,
      customerName: input.customerName,
      phone: input.phone,
      createdAt: new Date().toISOString(),
    }
    writeBookings([booking, ...bookings()])
    return booking
  },
  async getBooking(id) {
    return bookings().find((b) => b.id === id)
  },
  async listBookings() {
    return bookings()
  },
}

export const api: CinemaRepository = mockRepository
