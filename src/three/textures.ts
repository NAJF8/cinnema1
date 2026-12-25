import * as THREE from 'three'

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return { c, g: c.getContext('2d')! }
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

export function textTexture(text: string, o: { size?: number; color?: string; bg?: string; weight?: number; w?: number; h?: number; font?: string; spacing?: string } = {}) {
  const { size = 64, color = '#f2ece4', bg, weight = 700, w = 128, h = 128, font = 'IBM Plex Sans, IBM Plex Sans Arabic, sans-serif', spacing } = o
  const { c, g } = canvas(w, h)
  if (bg) {
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
  }
  g.fillStyle = color
  g.font = `${weight} ${size}px ${font}`
  if (spacing) (g as unknown as { letterSpacing: string }).letterSpacing = spacing
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, w / 2, h / 2 + size * 0.04)
  return tex(c)
}

export function checkTexture() {
  const { c, g } = canvas(128, 128)
  g.fillStyle = 'rgba(255,255,255,0.0)'
  g.strokeStyle = '#fff3ee'
  g.lineWidth = 9
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.arc(64, 64, 50, 0, Math.PI * 2)
  g.stroke()
  g.beginPath()
  g.moveTo(40, 66)
  g.lineTo(58, 84)
  g.lineTo(90, 46)
  g.stroke()
  return tex(c)
}

export function crossTexture() {
  const { c, g } = canvas(128, 128)
  g.strokeStyle = '#b7aea4'
  g.globalAlpha = 0.85
  g.lineWidth = 12
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(34, 34)
  g.lineTo(94, 94)
  g.moveTo(94, 34)
  g.lineTo(34, 94)
  g.stroke()
  return tex(c)
}

export function glowTexture(color = '255,90,86') {
  const { c, g } = canvas(128, 128)
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62)
  gr.addColorStop(0, `rgba(${color},0.55)`)
  gr.addColorStop(0.55, `rgba(${color},0.14)`)
  gr.addColorStop(1, `rgba(${color},0)`)
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 128)
  return tex(c)
}

export function blobTexture() {
  const { c, g } = canvas(64, 64)
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31)
  gr.addColorStop(0, 'rgba(0,0,0,0.85)')
  gr.addColorStop(0.6, 'rgba(0,0,0,0.35)')
  gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 64, 64)
  return tex(c)
}

/** Projected "film still": layered dunes, low sun and letterbox bars, tinted by the movie's key colours. */
export function screenTexture(hue: number, accentHue: number, label: string, posterUrl?: string, onLoad?: () => void) {
  const W = 1024
  const H = 440
  const { c, g } = canvas(W, H)
  const sky = g.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, `hsl(${hue} 45% 18%)`)
  sky.addColorStop(0.55, `hsl(${accentHue} 70% 52%)`)
  sky.addColorStop(1, `hsl(${accentHue} 85% 72%)`)
  g.fillStyle = sky
  g.fillRect(0, 0, W, H)
  const sun = g.createRadialGradient(660, 268, 6, 660, 268, 190)
  sun.addColorStop(0, 'rgba(255,248,230,1)')
  sun.addColorStop(0.18, `hsla(${accentHue} 100% 80% / .9)`)
  sun.addColorStop(1, `hsla(${accentHue} 90% 60% / 0)`)
  g.fillStyle = sun
  g.fillRect(0, 0, W, H)
  const layers = [
    { y: 270, a: 38, col: `hsl(${hue} 40% 30%)`, f: 0.006 },
    { y: 310, a: 30, col: `hsl(${hue} 42% 20%)`, f: 0.009 },
    { y: 350, a: 24, col: `hsl(${hue} 45% 11%)`, f: 0.013 },
  ]
  layers.forEach((l, k) => {
    g.fillStyle = l.col
    g.beginPath()
    g.moveTo(0, H)
    for (let x = 0; x <= W; x += 8) g.lineTo(x, l.y + Math.sin(x * l.f + k * 2) * l.a + Math.sin(x * l.f * 2.7 + k) * l.a * 0.4)
    g.lineTo(W, H)
    g.fill()
  })
  g.fillStyle = '#000'
  g.fillRect(0, 0, W, 34)
  g.fillRect(0, H - 52, W, 52)
  g.fillStyle = 'rgba(255,255,255,0.5)'
  g.font = '600 22px IBM Plex Sans, IBM Plex Sans Arabic, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;(g as unknown as { letterSpacing: string }).letterSpacing = '12px'
  g.fillText(label, W / 2, H - 26)
  const t = tex(c)
  if (posterUrl) {
    const img = new Image()
    img.onload = () => {
      // blurred poster fills the screen, the sharp poster sits in the middle
      g.save()
      g.filter = 'blur(18px) brightness(0.8)'
      const s = Math.max(W / img.width, H / img.height) * 1.15
      g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s)
      g.restore()
      const ph = H - 70
      const pw = (img.width / img.height) * ph
      g.drawImage(img, (W - pw) / 2, 22, pw, ph)
      g.fillStyle = '#000'
      g.fillRect(0, H - 40, W, 40)
      g.fillStyle = 'rgba(255,255,255,0.5)'
      g.font = '600 20px IBM Plex Sans, IBM Plex Sans Arabic, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(label, W / 2, H - 20)
      t.needsUpdate = true
      onLoad?.()
    }
    img.src = posterUrl
  }
  return t
}

export function exitSign(label: string) {
  const { c, g } = canvas(256, 96)
  g.fillStyle = '#0d1f14'
  g.fillRect(0, 0, 256, 96)
  g.fillStyle = '#6fe39a'
  g.font = '700 46px IBM Plex Sans, IBM Plex Sans Arabic, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(label, 128, 50)
  return tex(c)
}

/** Blue floor marker with the wheelchair pictogram. */
export function wheelchairTexture() {
  const { c, g } = canvas(256, 256)
  g.fillStyle = '#1b5fb0'
  g.beginPath()
  g.roundRect(18, 18, 220, 220, 44)
  g.fill()
  g.strokeStyle = '#ffffff'
  g.fillStyle = '#ffffff'
  g.lineWidth = 15
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.arc(122, 62, 17, 0, Math.PI * 2)
  g.fill()
  g.beginPath()
  g.moveTo(122, 96)
  g.lineTo(122, 150)
  g.lineTo(172, 150)
  g.lineTo(194, 200)
  g.moveTo(98, 122)
  g.lineTo(150, 122)
  g.stroke()
  g.beginPath()
  g.arc(112, 168, 42, -Math.PI * 0.35, Math.PI * 1.1)
  g.stroke()
  return tex(c)
}
