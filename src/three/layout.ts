import type { Seat } from '../domain/types'

/** World units ≈ metres. Screen sits at z = 0, audience at +z looking toward -z. */
export const PITCH = 1.0
export const ROW_PITCH = 1.22
export const RAKE = 0.27
export const AISLE_EXTRA = 0.55
export const FIRST_ROW_Z = 6.2
export const SEAT_W = 0.84

export interface Placement {
  seat: Seat
  index: number
  x: number
  y: number // floor height of the row
  z: number
  w: number
}

export interface HallLayout {
  placements: Placement[]
  width: number // interior width
  zStart: number
  zEnd: number // back wall
  rows: { label: string; y: number; z: number; index: number }[]
  /** x positions (centre) of aisle gaps per row, for step lighting */
  aisleX: number
  maxY: number
}

export function computeLayout(seats: Seat[]): HallLayout {
  const byRow = new Map<number, Seat[]>()
  for (const s of seats) byRow.set(s.rowIndex, [...(byRow.get(s.rowIndex) ?? []), s])
  const maxSlots = Math.max(...seats.map((s) => s.rowSlots))
  const placements: Placement[] = []
  const rows: HallLayout['rows'] = []
  const aisleX = 0
  for (const [ri, list] of [...byRow.entries()].sort((a, b) => a[0] - b[0])) {
    const sorted = [...list].sort((a, b) => a.col - b.col)
    // Find where the aisle gap sits in this row (a missing slot between neighbours).
    let aisleCol = -1
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].col - (sorted[i - 1].col + sorted[i - 1].span) === 1) aisleCol = sorted[i].col
    }
    const y = ri * RAKE
    const z = FIRST_ROW_Z + ri * ROW_PITCH
    rows.push({ label: sorted[0].row, y, z, index: ri })
    for (const s of sorted) {
      const slotCentre = s.col + s.span / 2 - sorted[0].rowSlots / 2
      const side = aisleCol < 0 ? 0 : s.col >= aisleCol ? 1 : -1
      const x = slotCentre * PITCH + side * (AISLE_EXTRA / 2)
      placements.push({ seat: s, index: placements.length, x, y, z, w: s.span === 2 ? PITCH * 2 - (PITCH - SEAT_W) : SEAT_W })
    }
  }
  const width = maxSlots * PITCH + AISLE_EXTRA + 3.2
  const lastZ = FIRST_ROW_Z + (rows.length - 1) * ROW_PITCH
  return {
    placements,
    width,
    zStart: -2.2,
    zEnd: lastZ + 3.4,
    rows,
    aisleX,
    maxY: (rows.length - 1) * RAKE,
  }
}
