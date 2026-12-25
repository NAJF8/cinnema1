import { create } from 'zustand'
import { EXTRAS } from '../data/extras'

const KEY = 'cinema-iraq.basket.v1'
const MAX_PER_ITEM = 10

function load(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>
    return Object.fromEntries(Object.entries(v).filter(([id, n]) => EXTRAS.some((e) => e.id === id) && Number.isInteger(n) && n > 0))
  } catch {
    return {}
  }
}

interface State {
  qty: Record<string, number>
  add: (id: string, delta: number) => void
  clear: () => void
}

/** Food basket shared by the Extras tab and checkout. Stored in this browser only. */
export const useBasket = create<State>((set, get) => {
  const save = (qty: Record<string, number>) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(qty))
    } catch {
      /* ignore */
    }
    set({ qty })
  }
  return {
    qty: load(),
    add: (id, delta) => {
      const n = Math.min(MAX_PER_ITEM, Math.max(0, (get().qty[id] ?? 0) + delta))
      const qty = { ...get().qty, [id]: n }
      if (n === 0) delete qty[id]
      save(qty)
    },
    clear: () => save({}),
  }
})

export const basketLines = (qty: Record<string, number>) => EXTRAS.filter((e) => qty[e.id] > 0).map((e) => ({ item: e, qty: qty[e.id] }))
export const basketTotal = (qty: Record<string, number>) => basketLines(qty).reduce((n, l) => n + l.item.price * l.qty, 0)
