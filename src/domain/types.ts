/**
 * Domain model. Every entity is addressed by id and carries no UI concerns,
 * so the mock repository can be swapped for a REST/GraphQL backend (and an
 * admin dashboard) without touching components.
 */
export type SeatType = 'standard' | 'premium' | 'couple'
export type SeatStatus = 'available' | 'reserved' | 'disabled'
export type HallClass = 'regular' | 'vip' | 'gold' | 'atmos' | 'max' | 'imax' | 'outdoor'

export interface Cinema {
  id: string
  /** Venue name, e.g. "Iraq Mall". Brand prefix is added by `cinemaName()`. */
  name: string
  nameAr: string
  city: string
  cityAr: string
  address: string
  addressAr: string
  hallIds: string[]
}

/** Declarative description of a hall: the seat grid is generated from it. */
export interface RowSpec {
  label: string
  /** Seat tier of the row. */
  type: SeatType
  /** Number of seats (couple rows: number of couple seats). */
  count: number
  /** Optional seat numbers that are physically unavailable (maintenance, pillar…). */
  disabled?: number[]
  /** Seat numbers that are wheelchair spaces (no chair; priced as a standard seat). Adjacent seats become companion seats. */
  accessible?: number[]
}

export interface Hall {
  id: string
  cinemaId: string
  name: string
  nameAr: string
  hallClass: HallClass
  rows: RowSpec[]
  /** Aisle sits after this many seats counted from the left of the row. */
  aisleAfter: number
}

export interface Movie {
  id: string
  title: string
  arabicTitle: string
  tagline: string
  taglineAr: string
  synopsis: string
  synopsisAr: string
  genres: string[]
  genresAr: string[]
  durationMin: number
  rating: string
  score: number
  releaseDate: string // ISO date
  status: 'now_showing' | 'coming_soon'
  /** Premium screens (MAX / IMAX) this title is programmed into, besides regular halls. */
  /** Top-billed cast, as announced. */
  cast?: string[]
  formats?: ('max' | 'imax')[]
  /** Procedural art direction (no stock imagery is shipped). */
  art: PosterArt
  director: string
  language: string
  languageAr: string
  /** Official YouTube video id. Without it the trailer button opens a YouTube search instead. */
  trailerId?: string
}

export type PosterMotif = 'arch' | 'sun' | 'skyline' | 'waves' | 'tower' | 'lanterns' | 'grid'
export interface PosterArt {
  hue: number // 0-360 dominant tone
  accentHue: number
  motif: PosterMotif
}

export interface Showtime {
  id: string
  movieId: string
  cinemaId: string
  hallId: string
  date: string // YYYY-MM-DD (local)
  time: string // HH:mm 24h
}

export interface Seat {
  id: string // e.g. "F8"
  row: string
  number: number
  type: SeatType
  status: SeatStatus
  price: number // IQD
  /** Column slot, aisle included, used for layout (0-based). */
  col: number
  /** Slots occupied (couple seats are double width). */
  span: 1 | 2
  rowIndex: number
  /** Seats in the row incl. aisle gap, used for centring. */
  rowSlots: number
  /** Wheelchair space: no physical seat, a marked floor area. */
  accessible?: boolean
  /** Seat next to a wheelchair space, meant for the companion. */
  companion?: boolean
}

export type PaymentMethod = 'cash' | 'card' | 'zaincash' | 'asiapay'

export interface Booking {
  id: string
  userId: string
  showtimeId: string
  seats: { id: string; type: SeatType; price: number }[]
  /** Food and drinks ordered with the booking (prices at booking time). */
  extras?: { id: string; qty: number; price: number }[]
  /** Loyalty voucher credit already taken off `total`. */
  discount?: number
  total: number
  status: 'confirmed' | 'cancelled'
  paymentMethod: PaymentMethod
  customerName: string
  phone: string
  createdAt: string
}
