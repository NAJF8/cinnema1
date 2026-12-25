import { create } from 'zustand'

const KEY = 'cinema-iraq.vouchers.v1'

/** Rewards members can buy with points. Each becomes a voucher worth `value` IQD off a booking. */
export const REWARDS = [
  { id: 'r5', cost: 50, value: 5000 },
  { id: 'r12', cost: 100, value: 12000 },
  { id: 'r32', cost: 250, value: 32000 },
] as const

export interface Voucher {
  id: string
  code: string
  phone: string
  cost: number
  value: number
  at: number
  usedBookingId?: string
}

function load(): Voucher[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

interface State {
  vouchers: Voucher[]
  redeem: (phone: string, rewardId: string, balance: number) => Voucher | null
  markUsed: (ids: string[], bookingId: string) => void
}

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeCode = () => 'IC-' + Array.from({ length: 6 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('')

export const useVouchers = create<State>((set, get) => {
  const save = (vouchers: Voucher[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(vouchers))
    } catch {
      /* ignore */
    }
    set({ vouchers })
  }
  return {
    vouchers: load(),
    redeem: (phone, rewardId, balance) => {
      const r = REWARDS.find((x) => x.id === rewardId)
      if (!r || balance < r.cost) return null
      const v: Voucher = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, code: makeCode(), phone, cost: r.cost, value: r.value, at: Date.now() }
      save([v, ...get().vouchers])
      return v
    },
    markUsed: (ids, bookingId) => save(get().vouchers.map((v) => (ids.includes(v.id) ? { ...v, usedBookingId: bookingId } : v))),
  }
})

export const vouchersOf = (all: Voucher[], phone: string) => all.filter((v) => v.phone === phone)
export const spentPoints = (all: Voucher[], phone: string) => vouchersOf(all, phone).reduce((n, v) => n + v.cost, 0)
