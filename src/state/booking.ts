import { create } from 'zustand'
import { MAX_SEATS } from '../domain/pricing'

/** Cross-page booking draft. Seat data itself always comes from the repository. */
interface BookingDraft {
  showtimeId: string | null
  seatIds: string[]
  holdUntil: number | null
  /** Price snapshot so summary shows instantly. */
  begin: (showtimeId: string) => void
  toggle: (seatId: string) => 'added' | 'removed' | 'limit'
  remove: (seatId: string) => void
  clear: () => void
  startHold: (ms: number) => void
  prune: (validIds: Set<string>) => void
}

export const useBooking = create<BookingDraft>((set, get) => ({
  showtimeId: null,
  seatIds: [],
  holdUntil: null,
  begin: (showtimeId) => {
    if (get().showtimeId !== showtimeId) set({ showtimeId, seatIds: [], holdUntil: null })
  },
  toggle: (seatId) => {
    const { seatIds } = get()
    if (seatIds.includes(seatId)) {
      set({ seatIds: seatIds.filter((s) => s !== seatId) })
      return 'removed'
    }
    if (seatIds.length >= MAX_SEATS) return 'limit'
    set({ seatIds: [...seatIds, seatId] })
    return 'added'
  },
  remove: (seatId) => set({ seatIds: get().seatIds.filter((s) => s !== seatId) }),
  clear: () => set({ seatIds: [], holdUntil: null, showtimeId: null }),
  startHold: (ms) => set({ holdUntil: Date.now() + ms }),
  prune: (valid) => set({ seatIds: get().seatIds.filter((s) => valid.has(s)) }),
}))
