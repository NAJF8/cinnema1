import { useId, useState, type ReactNode } from 'react'
import type { Movie } from '../domain/types'

/**
 * Procedural key-art. Original, resolution independent and ~1KB per poster,
 * so no image assets ship with the demo. Production swaps this for real
 * `poster` / `backdrop` URLs from the Movie entity.
 */
type Props = { movie: Movie; variant: 'poster' | 'backdrop'; className?: string }

const POSTERS = import.meta.glob('../assets/posters/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
export const posterFor = (id: string) => Object.entries(POSTERS).find(([k]) => k.split('/').pop()!.replace(/\.[^.]+$/, '') === id)?.[1]

export function Art({ movie, variant, className }: Props) {
  const src = posterFor(movie.id)
  const [bad, setBad] = useState(false)
  // Non-portrait artwork (landscape banners, squares) is shown whole over a blurred copy,
  // so titles printed on it are not cropped by the 2:3 poster frame.
  const [wide, setWide] = useState(false)
  if (src && !bad && variant === 'poster') {
    const fill = { width: '100%', height: '100%', display: 'block' } as const
    return (
      <span className={className} style={{ ...fill, position: 'relative', overflow: 'hidden', background: '#0b0b0d' }}>
        {wide && <img src={src} alt="" aria-hidden="true" style={{ ...fill, position: 'absolute', inset: 0, objectFit: 'cover', filter: 'blur(18px) brightness(0.55)', transform: 'scale(1.2)' }} />}
        <img
          src={src}
          alt={movie.title}
          loading="lazy"
          decoding="async"
          onLoad={(e) => setWide(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight > 0.8)}
          onError={() => setBad(true)}
          style={{ ...fill, position: 'relative', objectFit: wide ? 'contain' : 'cover' }}
        />
      </span>
    )
  }
  return <ArtSvg movie={movie} variant={variant} className={className} />
}

function ArtSvg({ movie, variant, className }: Props) {
  const uid = useId().replace(/:/g, '')
  const { hue, accentHue, motif } = movie.art
  const w = variant === 'poster' ? 300 : 1200
  const h = variant === 'poster' ? 450 : 675
  const bg0 = `hsl(${hue} 46% 17%)`
  const bg1 = `hsl(${hue} 55% 5%)`
  const ac = `hsl(${accentHue} 78% 62%)`
  const ac2 = `hsl(${accentHue} 70% 42%)`
  const fg = `hsl(${hue} 30% 76%)`

  return (
    <svg
      className={className}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={movie.title}
      focusable="false"
    >
      <defs>
        <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bg0} />
          <stop offset="1" stopColor={bg1} />
        </linearGradient>
        <radialGradient id={`glow${uid}`} cx="50%" cy="62%" r="55%">
          <stop offset="0" stopColor={ac} stopOpacity="0.55" />
          <stop offset="1" stopColor={ac} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#bg${uid})`} />
      <rect width={w} height={h} fill={`url(#glow${uid})`} />
      {motifs[motif]({ w, h, ac, ac2, fg, bg1 })}
      {variant === 'poster' && <TitleBlock movie={movie} w={w} h={h} fg={fg} ac={ac} />}
    </svg>
  )
}

/** Typographic title treatment so a poster without a licensed image still reads as a poster. */
function TitleBlock({ movie, w, h, fg }: { movie: Movie; w: number; h: number; fg: string; ac?: string }) {
  const [main, sub] = movie.title.split(/:\s*/)
  const fit = (t: string, size: number) => (t.length * size * 0.52 > w * 0.84 ? { textLength: w * 0.84, lengthAdjust: 'spacingAndGlyphs' as const } : {})
  const s1 = w * 0.13
  const s2 = w * 0.075
  return (
    <g fontFamily="'Instrument Serif', 'IBM Plex Sans', serif" textAnchor="middle" fill="#fff">
      <rect x="0" y={h * 0.66} width={w} height={h * 0.34} fill="url(#fade)" opacity="0" />
      <text x={w / 2} y={h * 0.84} fontSize={s1} letterSpacing={w * 0.004} {...fit(main.toUpperCase(), s1)}>{main.toUpperCase()}</text>
      {sub && <text x={w / 2} y={h * 0.84 + s2 * 1.5} fontSize={s2} fill={fg} letterSpacing={w * 0.01} {...fit(sub.toUpperCase(), s2)}>{sub.toUpperCase()}</text>}
    </g>
  )
}

type MP = { w: number; h: number; ac: string; ac2: string; fg: string; bg1: string }

const motifs: Record<Movie['art']['motif'], (p: MP) => ReactNode> = {
  arch: ({ w, h, ac, fg, bg1 }) => {
    const cx = w / 2
    const base = h * 0.78
    const r0 = Math.min(w, h) * 0.34
    return (
      <g>
        <circle cx={cx} cy={base - r0 * 1.15} r={r0 * 0.34} fill={ac} />
        {[1, 0.78, 0.56].map((k, i) => (
          <path
            key={i}
            d={`M${cx - r0 * k} ${base} V${base - r0 * k * 1.2} a${r0 * k} ${r0 * k} 0 0 1 ${r0 * k * 2} 0 V${base}`}
            fill={i === 2 ? bg1 : 'none'}
            stroke={fg}
            strokeOpacity={0.35 + i * 0.15}
            strokeWidth={w / 150}
          />
        ))}
        <rect x="0" y={base} width={w} height={h - base} fill={bg1} />
        <path d={`M0 ${base}H${w}`} stroke={fg} strokeOpacity="0.4" strokeWidth={w / 300} />
      </g>
    )
  },
  sun: ({ w, h, ac, ac2, bg1 }) => {
    const cx = w / 2
    const hz = h * 0.7
    const r = Math.min(w, h) * 0.3
    const palms = [0.18, 0.3, 0.74, 0.86]
    return (
      <g>
        <circle cx={cx} cy={hz - r * 0.2} r={r} fill={ac} />
        <rect x="0" y={hz} width={w} height={h - hz} fill={bg1} />
        {palms.map((p, i) => {
          const x = w * p
          const ph = h * (0.18 + (i % 2) * 0.07)
          return (
            <g key={i} stroke={bg1} strokeWidth={w / 120} strokeLinecap="round" fill="none">
              <path d={`M${x} ${hz + 4}Q${x + 6} ${hz - ph / 2} ${x} ${hz - ph}`} stroke={bg1} />
              {[-1, -0.5, 0.5, 1].map((d, j) => (
                <path key={j} d={`M${x} ${hz - ph}q${d * ph * 0.35} ${-ph * 0.12} ${d * ph * 0.45} ${ph * 0.12}`} />
              ))}
            </g>
          )
        })}
        <path d={`M0 ${hz}H${w}`} stroke={ac2} strokeOpacity="0.6" strokeWidth={w / 300} />
      </g>
    )
  },
  skyline: ({ w, h, ac, ac2, fg, bg1 }) => {
    const base = h * 0.82
    const n = w > 500 ? 28 : 11
    const bw = w / n
    return (
      <g>
        <circle cx={w * 0.5} cy={h * 0.36} r={Math.min(w, h) * 0.2} fill="none" stroke={ac} strokeWidth={w / 90} />
        {Array.from({ length: n }, (_, i) => {
          const bh = h * (0.12 + ((i * 37) % 11) / 11 * 0.34)
          return (
            <g key={i}>
              <rect x={i * bw + 1} y={base - bh} width={bw - 2} height={bh} fill={bg1} stroke={fg} strokeOpacity="0.25" />
              {[0.3, 0.55, 0.8].map((k, j) =>
                (i + j) % 2 === 0 ? <rect key={j} x={i * bw + bw * 0.3} y={base - bh * k} width={bw * 0.4} height={h * 0.008} fill={j % 2 ? ac : ac2} /> : null,
              )}
            </g>
          )
        })}
        <rect x="0" y={base} width={w} height={h - base} fill={bg1} />
      </g>
    )
  },
  waves: ({ w, h, ac, fg, bg1 }) => {
    const rows = 7
    return (
      <g>
        <circle cx={w * 0.66} cy={h * 0.3} r={Math.min(w, h) * 0.12} fill={ac} />
        {Array.from({ length: rows }, (_, i) => {
          const y = h * (0.52 + i * 0.065)
          const a = h * 0.018 * (1 + i * 0.3)
          let d = `M0 ${y}`
          for (let x = 0; x <= w; x += w / 8) d += ` Q${x + w / 16} ${y - a} ${x + w / 8} ${y}`
          return <path key={i} d={d} fill="none" stroke={fg} strokeOpacity={0.15 + i * 0.09} strokeWidth={w / 200} />
        })}
        <rect x="0" y={h * 0.95} width={w} height={h * 0.05} fill={bg1} />
      </g>
    )
  },
  tower: ({ w, h, ac, fg, bg1 }) => {
    const cx = w / 2
    const base = h * 0.8
    const steps = 5
    const tw = w * 0.56
    const sh = h * 0.075
    return (
      <g>
        <circle cx={cx} cy={h * 0.28} r={Math.min(w, h) * 0.1} fill={ac} />
        {Array.from({ length: steps }, (_, i) => {
          const sw = tw * (1 - i * 0.17)
          return <rect key={i} x={cx - sw / 2} y={base - (i + 1) * sh} width={sw} height={sh} fill={bg1} stroke={fg} strokeOpacity={0.55} strokeWidth={w / 300} />
        })}
        <path d={`M${cx} ${base - steps * sh} V${base - steps * sh - h * 0.12}`} stroke={fg} strokeOpacity="0.6" strokeWidth={w / 150} />
        <rect x="0" y={base} width={w} height={h - base} fill={bg1} />
      </g>
    )
  },
  lanterns: ({ w, h, ac, fg, bg1 }) => {
    const pts = [0.2, 0.42, 0.62, 0.8, 0.5]
    return (
      <g>
        {pts.map((p, i) => {
          const x = w * p
          const y = h * (0.22 + (i % 3) * 0.12)
          const r = Math.min(w, h) * (0.04 + (i % 2) * 0.015)
          return (
            <g key={i}>
              <path d={`M${x} 0V${y - r}`} stroke={fg} strokeOpacity="0.3" />
              <ellipse cx={x} cy={y} rx={r * 0.8} ry={r} fill={ac} opacity={0.9} />
              <ellipse cx={x} cy={y} rx={r * 2.4} ry={r * 2.8} fill={ac} opacity={0.08} />
            </g>
          )
        })}
        {Array.from({ length: 22 }, (_, i) => {
          const x = (w / 22) * i + w / 44
          const rh = h * (0.12 + ((i * 7) % 5) * 0.03)
          return <path key={i} d={`M${x} ${h * 0.9}Q${x + (i % 2 ? 5 : -5)} ${h * 0.9 - rh / 2} ${x} ${h * 0.9 - rh}`} stroke={fg} strokeOpacity="0.45" fill="none" strokeWidth={w / 220} />
        })}
        <rect x="0" y={h * 0.9} width={w} height={h * 0.1} fill={bg1} />
      </g>
    )
  },
  grid: ({ w, h, ac, fg, bg1 }) => {
    const hz = h * 0.5
    const lines = 9
    return (
      <g>
        <circle cx={w * 0.5} cy={hz - h * 0.04} r={Math.min(w, h) * 0.17} fill="none" stroke={ac} strokeWidth={w / 120} />
        <rect x="0" y={hz} width={w} height={h - hz} fill={bg1} />
        {Array.from({ length: lines }, (_, i) => {
          const t = (i / (lines - 1)) * 2 - 1
          return <path key={i} d={`M${w / 2 + t * w * 0.05} ${hz}L${w / 2 + t * w * 0.9} ${h}`} stroke={fg} strokeOpacity="0.25" />
        })}
        {Array.from({ length: 6 }, (_, i) => {
          const y = hz + (h - hz) * Math.pow((i + 1) / 6, 2)
          return <path key={i} d={`M0 ${y}H${w}`} stroke={fg} strokeOpacity="0.25" />
        })}
      </g>
    )
  },
}
