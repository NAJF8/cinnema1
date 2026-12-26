import { useMemo, useRef } from 'react'
import type { Seat } from '../domain/types'
import { useI18n } from '../i18n'
import { formatIQD } from '../lib/format'
import { IconAccessible, IconCheck, IconUsers, IconX } from './Icons'

export function useSeatKind() {
  const { t } = useI18n()
  return (s: Pick<Seat, 'type' | 'accessible' | 'companion'>) => (s.accessible ? t('seat_accessible') : s.companion ? `${s.type === 'premium' ? t('seat_premium') : t('seat_standard')} · ${t('seat_companion')}` : s.type === 'premium' ? t('seat_premium') : s.type === 'couple' ? t('seat_couple') : t('seat_standard'))
}

interface Props {
  seats: Seat[]
  selected: ReadonlySet<string>
  onToggle: (seat: Seat) => void
  onActive: (id: string | null) => void
  screenLabel: string
  entranceLabel: string
  /** Secondary overview under the 3D view: smaller cells, mirrors the main controls. */
  compact?: boolean
}

/**
 * Accessible fallback / alternative to the 3D room. Every seat is a real
 * button with a full label, arrow-key navigation and shape-based states.
 */
export function SeatMap2D({ seats, selected, onToggle, onActive, screenLabel, entranceLabel, compact }: Props) {
  const { t, lang } = useI18n()
  const kind = useSeatKind()
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const rows = useMemo(() => {
    const m = new Map<number, Seat[]>()
    for (const s of seats) m.set(s.rowIndex, [...(m.get(s.rowIndex) ?? []), s])
    return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([, list]) => list.sort((a, b) => a.col - b.col))
  }, [seats])
  const maxSlots = Math.max(...seats.map((s) => s.rowSlots))

  const move = (from: Seat, dr: number, dc: number) => {
    const ri = rows.findIndex((r) => r[0].row === from.row)
    const rowList = rows[ri + dr] ?? rows[ri]
    if (dr === 0) {
      const idx = rowList.findIndex((s) => s.id === from.id) + dc
      const to = rowList[idx]
      if (to) refs.current.get(to.id)?.focus()
      return
    }
    const fx = from.col + from.span / 2 - from.rowSlots / 2
    let best = rowList[0]
    let bd = Infinity
    for (const s of rowList) {
      const d = Math.abs(s.col + s.span / 2 - s.rowSlots / 2 - fx)
      if (d < bd) (bd = d), (best = s)
    }
    refs.current.get(best.id)?.focus()
  }

  const onKey = (e: React.KeyboardEvent, seat: Seat) => {
    const map: Record<string, [number, number]> = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }
    const m = map[e.key]
    if (!m) return
    e.preventDefault()
    move(seat, m[0], m[1])
  }

  const status = (s: Seat) => (selected.has(s.id) ? 'selected' : s.status)

  return (
    <div className={`map2d ${compact ? 'map2d--compact' : ''}`} role="group" aria-label={t(compact ? 'mini_map' : 'map_a11y')}>
      <div className="map2d__inner" style={compact ? undefined : { minWidth: maxSlots * 24 + 56 }}>
        <div className="screen2d" aria-hidden>
          <svg viewBox="0 0 400 54" preserveAspectRatio="none">
            <defs>
              <linearGradient id="s2d" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f2ece4" stopOpacity=".95" />
                <stop offset="1" stopColor="#f2ece4" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 40 Q200 -4 400 40 L400 46 Q200 2 0 46Z" fill="#f2ece4" />
            <path d="M0 46 Q200 2 400 46 L400 54 L0 54Z" fill="url(#s2d)" opacity=".25" />
          </svg>
          <span>{screenLabel}</span>
        </div>
        <div className="rows">
          {rows.map((list) => {
            const first = list[0]
            const slots = first.rowSlots
            const offset = (maxSlots - slots) / 2
            return (
              <div key={first.row} className="rowline" style={{ ['--cell' as string]: compact ? 'clamp(11px, 2.9vw, 16px)' : 'clamp(24px, 6.4vw, 38px)' }}>
                <span className="rowline__lab" aria-hidden>{first.row}</span>
                <div className="rowline__seats">
                  {list.map((s) => {
                    const st = status(s)
                    const left = ((s.col + offset) / maxSlots) * 100
                    const width = (s.span / maxSlots) * 100
                    const disabled = s.status !== 'available'
                    return (
                      <button
                        key={s.id}
                        ref={(el) => {
                          if (el) refs.current.set(s.id, el)
                          else refs.current.delete(s.id)
                        }}
                        type="button"
                        className="seat2d"
                        data-status={st}
                        data-type={s.accessible ? 'accessible' : s.type}
                        data-companion={s.companion || undefined}
                        style={{ left: `calc(${left}% + 1.5px)`, width: `calc(${width}% - 3px)` }}
                        aria-label={t('seat_a11y', s.id, kind(s), st === 'selected' ? t('selected') : t(s.status), formatIQD(s.price, lang))}
                        aria-pressed={disabled ? undefined : st === 'selected'}
                        aria-disabled={disabled || undefined}
                        onClick={() => {
                          onActive(s.id)
                          if (!disabled) onToggle(s)
                        }}
                        tabIndex={compact ? -1 : undefined}
                        onKeyDown={(e) => onKey(e, s)}
                        onFocus={() => onActive(s.id)}
                      >
                        {st === 'selected' ? <IconCheck className="ico" strokeWidth={3} /> : st === 'reserved' ? <IconX className="ico" strokeWidth={2.4} /> : st === 'disabled' ? null : s.accessible ? <IconAccessible className="ico" strokeWidth={2.2} /> : s.type === 'couple' ? <IconUsers className="ico" strokeWidth={2} /> : <span className="num">{s.number}</span>}
                      </button>
                    )
                  })}
                </div>
                <span className="rowline__lab" aria-hidden>{first.row}</span>
              </div>
            )
          })}
        </div>
        {!compact && <div className="map2d__aisle" aria-hidden>
          <span>{entranceLabel}</span>
          <span>{entranceLabel}</span>
        </div>}
      </div>
    </div>
  )
}

export function Legend() {
  const { t } = useI18n()
  const item = (cls: string, label: string, status: string, type: string, icon?: React.ReactNode, wide?: boolean) => (
    <li>
      <span className="seat2d" data-status={status} data-type={type} style={{ position: 'relative', width: wide ? 34 : 22, height: 22, display: 'grid' }} aria-hidden>
        {icon}
      </span>
      <span className={cls}>{label}</span>
    </li>
  )
  return (
    <ul className="legend" aria-label="Legend">
      {item('', t('available'), 'available', 'standard')}
      {item('', t('selected'), 'selected', 'standard', <IconCheck className="ico" strokeWidth={3} />)}
      {item('', t('reserved'), 'reserved', 'standard', <IconX className="ico" strokeWidth={2.4} />)}
      {item('', t('premium'), 'available', 'premium')}
      {item('', t('couple'), 'available', 'couple', <IconUsers className="ico" strokeWidth={2} />, true)}
      {item('', t('seat_accessible_short'), 'available', 'accessible', <IconAccessible className="ico" strokeWidth={2.2} />)}
    </ul>
  )
}
