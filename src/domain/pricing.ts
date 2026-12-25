import type { HallClass, SeatType } from './types'

/** IQD per seat (a couple seat is a double sofa, priced as one unit). */
const BASE: Record<SeatType, number> = { standard: 10000, premium: 15000, couple: 28000 }
const HALL_FACTOR: Record<HallClass, number> = { standard: 1, premium: 1.2, vip: 1.5 }

export function seatPrice(type: SeatType, hallClass: HallClass): number {
  return Math.round((BASE[type] * HALL_FACTOR[hallClass]) / 500) * 500
}

export const MAX_SEATS = 8
