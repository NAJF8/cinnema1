import { create } from 'zustand'
import type { Booking } from '../domain/types'

const KEY = 'cinema-iraq.profile.v1'

/** Demo account: stored only in this browser. No password, no server — replace with real auth when the API exists. */
export interface Profile {
  name: string
  phone: string
  memberId: string
  since: string
  avatar?: string
}

export const normPhone = (p: string) => p.replace(/[\s-]/g, '').replace(/^(\+?964)/, '0')

function load(): Profile | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}

interface State {
  profile: Profile | null
  create: (name: string, phone: string) => void
  clear: () => void
  rename: (name: string) => void
  setAvatar: (dataUrl: string | null) => void
}

export const useProfile = create<State>((set) => ({
  profile: load(),
  create: (name, phone) => {
    const ph = normPhone(phone)
    const profile: Profile = { name: name.trim(), phone: ph, memberId: `IC-${ph.slice(-4)}-${Math.abs([...ph].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36).toUpperCase().slice(0, 4).padEnd(4, '0')}`, since: new Date().toISOString() }
    localStorage.setItem(KEY, JSON.stringify(profile))
    set({ profile })
  },
  rename: (name) =>
    set((s) => {
      if (!s.profile) return s
      const profile = { ...s.profile, name: name.trim() }
      try {
        localStorage.setItem(KEY, JSON.stringify(profile))
      } catch {
        return s
      }
      return { profile }
    }),
  clear: () => {
    localStorage.removeItem(KEY)
    set({ profile: null })
  },
  setAvatar: (dataUrl) =>
    set((s) => {
      if (!s.profile) return s
      const profile = { ...s.profile, avatar: dataUrl ?? undefined }
      try {
        localStorage.setItem(KEY, JSON.stringify(profile))
      } catch {
        return s
      }
      return { profile }
    }),
}))

/** 1 point per 1,000 IQD on confirmed bookings. */
export const POINT_UNIT = 1000
export const TIERS = [
  { id: 'silver', min: 0 },
  { id: 'gold', min: 300 },
  { id: 'platinum', min: 1000 },
] as const
export type TierId = (typeof TIERS)[number]['id']

export const pointsFor = (b: Pick<Booking, 'total'>) => Math.floor(b.total / POINT_UNIT)

export function loyalty(bookings: Booking[], phone: string, spent = 0) {
  const mine = bookings.filter((b) => b.status === 'confirmed' && normPhone(b.phone) === phone)
  const points = mine.reduce((n, b) => n + pointsFor(b), 0)
  const idx = TIERS.reduce((a, tier, i) => (points >= tier.min ? i : a), 0)
  const next = TIERS[idx + 1]
  return { mine, points, balance: Math.max(0, points - spent), tier: TIERS[idx].id as TierId, next, toNext: next ? next.min - points : 0, progress: next ? (points - TIERS[idx].min) / (next.min - TIERS[idx].min) : 1 }
}
