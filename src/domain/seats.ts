import type { Hall, Seat } from './types'
import { seatPrice } from './pricing'
import { hashString, mulberry32 } from '../lib/rng'

/** Builds the seat grid of a hall from its declarative row spec. */
export function buildSeats(hall: Hall, reservedIds: ReadonlySet<string>): Seat[] {
  const seats: Seat[] = []
  const maxN = Math.max(...hall.rows.map((r) => (r.type === 'couple' ? r.count * 2 : r.count)))
  hall.rows.forEach((row, rowIndex) => {
    const couple = row.type === 'couple'
    const slotsWidth = couple ? row.count * 2 : row.count
    const aisle = couple
      ? slotsWidth === maxN
        ? hall.aisleAfter / 2
        : Math.floor(row.count / 2)
      : hall.aisleAfter
    const rowSlots = slotsWidth + (aisle > 0 && aisle < row.count ? 1 : 0)
    for (let i = 1; i <= row.count; i++) {
      const id = `${row.label}${i}`
      const gap = i > aisle && aisle > 0 ? 1 : 0
      const col = (couple ? (i - 1) * 2 : i - 1) + gap
      const disabled = row.disabled?.includes(i)
      const accessible = !!row.accessible?.includes(i) && !disabled
      const companion = !accessible && !disabled && !!row.accessible && (row.accessible.includes(i - 1) || row.accessible.includes(i + 1))
      seats.push({
        id,
        row: row.label,
        number: i,
        type: row.type,
        status: disabled ? 'disabled' : reservedIds.has(id) ? 'reserved' : 'available',
        price: seatPrice(accessible ? 'standard' : row.type, hall.hallClass),
        ...(accessible ? { accessible: true } : {}),
        ...(companion ? { companion: true } : {}),
        col,
        span: couple ? 2 : 1,
        rowIndex,
        rowSlots,
      })
    }
  })
  return seats
}

/** Deterministic demo occupancy: busier toward the centre of the room. */
export function demoReserved(hall: Hall, showtimeId: string): Set<string> {
  const rng = mulberry32(hashString(showtimeId))
  const density = 0.22 + rng() * 0.3
  const out = new Set<string>()
  hall.rows.forEach((row, ri) => {
    const rowWeight = 0.7 + 0.6 * Math.sin((Math.PI * (ri + 1)) / (hall.rows.length + 1))
    for (let i = 1; i <= row.count; i++) {
      const centre = 1 - Math.abs(i - (row.count + 1) / 2) / row.count
      const p = density * rowWeight * (0.6 + centre * 0.8) * (row.accessible?.includes(i) ? 0.12 : 1)
      if (rng() < p) out.add(`${row.label}${i}`)
    }
  })
  return out
}

export function seatLabel(type: Seat['type']): 'standard' | 'premium' | 'couple' {
  return type
}
