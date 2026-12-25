import { create } from 'zustand'
import { cinemas } from '../data/seed'
import { toISODate } from '../lib/format'

const KEY = 'cinema-iraq.cinema.v1'

function initialCinema(): string {
  try {
    const id = localStorage.getItem(KEY)
    if (id && cinemas.some((c) => c.id === id)) return id
  } catch {
    /* ignore */
  }
  return cinemas[0].id
}

/** App-wide browsing context: which venue and which day the user is looking at. */
interface AppState {
  cinemaId: string
  date: string
  setCinema: (id: string) => void
  setDate: (d: string) => void
}

export const useApp = create<AppState>((set) => ({
  cinemaId: initialCinema(),
  date: toISODate(new Date()),
  setCinema: (id) => {
    try {
      localStorage.setItem(KEY, id)
    } catch {
      /* ignore */
    }
    set({ cinemaId: id })
  },
  setDate: (date) => set({ date }),
}))

export function nextDays(n = 7): string[] {
  const t = new Date()
  return Array.from({ length: n }, (_, i) => toISODate(new Date(t.getFullYear(), t.getMonth(), t.getDate() + i)))
}
