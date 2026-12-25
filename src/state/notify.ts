import { create } from 'zustand'

const KEY = 'cinema-iraq.notify.v1'
const MAX_ITEMS = 40
export const LEADS = [30, 60, 180, 1440] as const
export const DEFAULT_LEAD = 60

/** What is needed to remind about a booking without hitting the API again. */
export interface Reminder {
  bookingId: string
  /** Minutes before the show. 0 = off. */
  lead: number
  startAt: number
  movieId: string
  cinemaId: string
  date: string
  time: string
  seats: string
  fired: boolean
}

export interface NotifItem {
  id: string
  kind: 'booked' | 'reminder'
  at: number
  read: boolean
  lead?: number
  bookingId: string
  movieId: string
  cinemaId: string
  date: string
  time: string
  seats: string
}

interface Persisted {
  reminders: Record<string, Reminder>
  items: NotifItem[]
  /** Reminder lead (minutes) applied to new bookings. 0 = off. */
  defaultLead?: number
}

function load(): Persisted {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Persisted | null
    if (v && typeof v === 'object' && v.reminders && Array.isArray(v.items)) return v
  } catch {
    /* ignore */
  }
  return { reminders: {}, items: [] }
}

export interface BookingSnap {
  bookingId: string
  movieId: string
  cinemaId: string
  date: string
  time: string
  seats: string
}

interface State extends Persisted {
  /** Record a fresh booking: confirmation notice + default reminder. */
  onBooked: (snap: BookingSnap) => void
  setDefaultLead: (lead: number) => void
  setLead: (snap: BookingSnap, lead: number) => void
  /** Fire due reminders. Returns the items that were just created. */
  tick: (now?: number) => NotifItem[]
  markAllRead: () => void
  clear: () => void
}

export const showStart = (date: string, time: string) => new Date(`${date}T${time}:00`).getTime()

export const useNotify = create<State>((set, get) => {
  const save = (p: Persisted) => {
    const next = { reminders: p.reminders, items: p.items.slice(0, MAX_ITEMS), defaultLead: p.defaultLead }
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
    set(next)
  }
  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  const reminderOf = (s: BookingSnap, lead: number, fired = false): Reminder => ({ ...s, lead, startAt: showStart(s.date, s.time), fired })
  return {
    ...load(),
    onBooked: (s) => {
      const { reminders, items } = get()
      const item: NotifItem = { id: uid(), kind: 'booked', at: Date.now(), read: false, ...s }
      const lead = get().defaultLead ?? DEFAULT_LEAD
      save({ reminders: { ...reminders, [s.bookingId]: reminderOf(s, lead) }, items: [item, ...items], defaultLead: get().defaultLead })
    },
    setDefaultLead: (lead) => save({ reminders: get().reminders, items: get().items, defaultLead: lead }),
    setLead: (s, lead) => {
      const { reminders, items } = get()
      save({ reminders: { ...reminders, [s.bookingId]: reminderOf(s, lead) }, items, defaultLead: get().defaultLead })
    },
    tick: (now = Date.now()) => {
      const { reminders, items } = get()
      const created: NotifItem[] = []
      const next = { ...reminders }
      for (const r of Object.values(reminders)) {
        if (r.lead <= 0 || r.fired) continue
        if (now < r.startAt - r.lead * 60000) continue
        next[r.bookingId] = { ...r, fired: true }
        // A reminder for a show that already started is useless: mark it done silently.
        if (now < r.startAt) created.push({ id: uid(), kind: 'reminder', at: now, read: false, lead: r.lead, bookingId: r.bookingId, movieId: r.movieId, cinemaId: r.cinemaId, date: r.date, time: r.time, seats: r.seats })
      }
      if (created.length || Object.values(next).some((r, i) => r !== Object.values(reminders)[i])) save({ reminders: next, items: [...created, ...items], defaultLead: get().defaultLead })
      return created
    },
    markAllRead: () => save({ reminders: get().reminders, items: get().items.map((i) => ({ ...i, read: true })), defaultLead: get().defaultLead }),
    clear: () => save({ reminders: get().reminders, items: [], defaultLead: get().defaultLead }),
  }
})
