import type { Booking, Cinema, Hall, Movie, Showtime } from '../domain/types'
import { cinemaName } from './names'
import { formatDate, formatIQD, formatTime, type Lang } from './format'

interface Input {
  booking: Booking
  showtime: Showtime
  movie: Movie
  cinema: Cinema
  hall: Hall
  lang: Lang
  qrDataUrl: string
  posterSvg: SVGElement | null
  logoUrl: string
  labels: { date: string; time: string; hall: string; seats: string; total: string; bookingId: string; demo: string; note: string }
}

const W = 1080
const H = 2080

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = () => rej(new Error('image_load_failed'))
    i.src = src
  })
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

/** Renders the ticket to a 1080×2080 PNG (story-friendly) with canvas, no extra dependency. */
export async function makeTicketImage(o: Input): Promise<Blob> {
  const { lang } = o
  const rtl = lang === 'ar'
  await Promise.all([
    document.fonts.load('700 40px "IBM Plex Sans Arabic"'),
    document.fonts.load('500 28px "IBM Plex Sans Arabic"'),
    document.fonts.load('700 40px "IBM Plex Sans"'),
    document.fonts.load('400 60px "Instrument Serif"'),
  ])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.direction = rtl ? 'rtl' : 'ltr'
  const start = rtl ? W - 150 : 150 // inner-start x
  const align = rtl ? 'right' : 'left'
  const font = rtl ? '"IBM Plex Sans Arabic", "IBM Plex Sans", sans-serif' : '"IBM Plex Sans", "IBM Plex Sans Arabic", sans-serif'

  // backdrop
  g.fillStyle = '#0b0b0c'
  g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(W / 2, 300, 20, W / 2, 300, 900)
  glow.addColorStop(0, 'rgba(225,18,26,0.28)')
  glow.addColorStop(1, 'rgba(225,18,26,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)

  // brand
  try {
    const logo = await loadImage(o.logoUrl)
    const lw = 330
    g.drawImage(logo, (W - lw) / 2, 70, lw, (lw * logo.height) / logo.width)
  } catch {
    /* logo optional */
  }

  // card with ticket notches
  const cx = 80
  const cy = 300
  const cw = W - 160
  const ch = 1660
  const notchY = cy + 960
  g.save()
  g.beginPath()
  g.roundRect(cx, cy, cw, ch, 44)
  g.moveTo(cx + 30, notchY)
  g.arc(cx, notchY, 30, 0, Math.PI * 2, true)
  g.moveTo(cx + cw + 30, notchY)
  g.arc(cx + cw, notchY, 30, 0, Math.PI * 2, true)
  g.fillStyle = '#f1f1ef'
  g.fill('evenodd')
  g.restore()
  g.save()
  g.strokeStyle = '#cdcdca'
  g.lineWidth = 3
  g.setLineDash([14, 12])
  g.beginPath()
  g.moveTo(cx + 60, notchY)
  g.lineTo(cx + cw - 60, notchY)
  g.stroke()
  g.restore()

  // header row
  g.fillStyle = '#0b0b0c'
  g.font = `700 34px ${font}`
  g.textAlign = align
  g.fillText(cinemaName(o.cinema, lang), start, cy + 90)
  const tagW = 110
  const tagX = rtl ? cx + 70 : cx + cw - 70 - tagW
  rr(g, tagX, cy + 56, tagW, 48, 8)
  g.fill()
  g.fillStyle = '#f1f1ef'
  g.font = `700 22px "IBM Plex Sans", sans-serif`
  g.textAlign = 'center'
  g.direction = 'ltr'
  g.fillText('DEMO', tagX + tagW / 2, cy + 88)
  g.direction = rtl ? 'rtl' : 'ltr'

  // poster + title
  const px = rtl ? cx + cw - 70 - 260 : cx + 70
  const py = cy + 150
  if (o.posterSvg) {
    try {
      const clone = o.posterSvg.cloneNode(true) as SVGElement
      clone.setAttribute('width', '300')
      clone.setAttribute('height', '450')
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone)))
      g.save()
      rr(g, px, py, 260, 390, 14)
      g.clip()
      g.drawImage(img, px, py, 260, 390)
      g.restore()
    } catch {
      /* poster optional */
    }
  }
  const tx = rtl ? px - 40 : px + 260 + 40
  g.fillStyle = '#0b0b0c'
  g.textAlign = align
  const title = rtl ? o.movie.arabicTitle : o.movie.title
  const alt = rtl ? o.movie.title : o.movie.arabicTitle
  g.font = rtl ? `700 64px ${font}` : `400 84px "Instrument Serif", serif`
  const maxW = cw - 140 - 260 - 40
  wrap(g, title, tx, py + (rtl ? 80 : 84), maxW, rtl ? 82 : 84, 3)
  g.fillStyle = '#6a6c70'
  g.font = `500 28px ${font}`
  g.fillText(alt, tx, py + 360)

  // details
  const rows: [string, string][] = [
    [o.labels.date, formatDate(o.showtime.date, lang, { day: 'numeric', month: 'short', year: 'numeric' })],
    [o.labels.time, formatTime(o.showtime.time, lang)],
    [o.labels.hall, rtl ? o.hall.nameAr : o.hall.name],
    [o.labels.total, formatIQD(o.booking.total, lang)],
  ]
  const colW = (cw - 140) / 2
  rows.forEach(([k, v], i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = rtl ? cx + cw - 70 - col * colW : cx + 70 + col * colW
    const y = py + 480 + row * 110
    g.textAlign = align
    g.fillStyle = '#7b7d82'
    g.font = `500 24px ${font}`
    g.fillText(k, x, y)
    g.fillStyle = '#0b0b0c'
    g.font = `700 34px ${font}`
    g.fillText(v, x, y + 46)
  })
  g.fillStyle = '#7b7d82'
  g.font = `500 24px ${font}`
  g.textAlign = align
  g.fillText(o.labels.seats, rtl ? cx + cw - 70 : cx + 70, py + 700)
  g.fillStyle = '#b3141c'
  g.font = `700 52px ${font}`
  wrap(g, o.booking.seats.map((s) => s.id).join('  ·  '), rtl ? cx + cw - 70 : cx + 70, py + 760, cw - 140, 60, 2)

  // QR + id
  const qr = await loadImage(o.qrDataUrl)
  const q = 330
  rr(g, (W - q - 40) / 2, notchY + 50, q + 40, q + 40, 20)
  g.fillStyle = '#fff'
  g.fill()
  g.imageSmoothingEnabled = false
  g.drawImage(qr, (W - q) / 2, notchY + 70, q, q)
  g.imageSmoothingEnabled = true
  g.textAlign = 'center'
  g.direction = 'ltr'
  g.fillStyle = '#7b7d82'
  g.font = `500 22px ${font}`
  g.fillText(o.labels.bookingId, W / 2, notchY + 490)
  g.fillStyle = '#0b0b0c'
  g.font = `700 44px "IBM Plex Sans", sans-serif`
  ;(g as unknown as { letterSpacing: string }).letterSpacing = '8px'
  g.fillText(o.booking.id, W / 2, notchY + 545)
  ;(g as unknown as { letterSpacing: string }).letterSpacing = '0px'
  g.direction = rtl ? 'rtl' : 'ltr'
  g.fillStyle = '#7b7d82'
  g.font = `500 24px ${font}`
  g.fillText(o.labels.note, W / 2, notchY + 590)

  g.fillStyle = 'rgba(241,241,239,0.4)'
  g.font = `500 24px ${font}`
  g.fillText(o.labels.demo, W / 2, H - 50)

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('blob_failed'))), 'image/png'))
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines: number) {
  const words = text.split(' ')
  let line = ''
  let n = 0
  for (const w of words) {
    const t = line ? `${line} ${w}` : w
    if (g.measureText(t).width > maxW && line) {
      g.fillText(line, x, y + n * lh)
      line = w
      if (++n >= maxLines) return
    } else line = t
  }
  if (line) g.fillText(line, x, y + n * lh)
}
