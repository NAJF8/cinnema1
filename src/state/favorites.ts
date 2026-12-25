import { create } from 'zustand'

const KEY = 'cinema-iraq.favorites.v1'

function load(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

interface State {
  ids: string[]
  toggle: (id: string) => void
  clear: () => void
}

/** Watchlist stored in this browser only. Swap for the account API once auth exists. */
export const useFavorites = create<State>((set, get) => ({
  ids: load(),
  toggle: (id) => {
    const ids = get().ids.includes(id) ? get().ids.filter((x) => x !== id) : [id, ...get().ids]
    try {
      localStorage.setItem(KEY, JSON.stringify(ids))
    } catch {
      /* storage full or blocked: keep in memory */
    }
    set({ ids })
  },
  clear: () => {
    try {
      localStorage.setItem(KEY, '[]')
    } catch {
      /* ignore */
    }
    set({ ids: [] })
  },
}))
