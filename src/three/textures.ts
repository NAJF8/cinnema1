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

/** Projected "film": soft vertical falloff tinted with the movie's key colour. */
export function screenTexture(hue: number, accentHue: number, label: string) {
  const { c, g } = canvas(1024, 440)
  const bg = g.createLinearGradient(0, 0, 0, 440)
  bg.addColorStop(0, `hsl(${hue} 40% 62%)`)
  bg.addColorStop(1, `hsl(${hue} 50% 28%)`)
  g.fillStyle = bg
  g.fillRect(0, 0, 1024, 440)
  const gl = g.createRadialGradient(512, 300, 10, 512, 300, 420)
  gl.addColorStop(0, `hsla(${accentHue} 90% 75% / 0.85)`)
  gl.addColorStop(1, `hsla(${accentHue} 90% 60% / 0)`)
  g.fillStyle = gl
  g.fillRect(0, 0, 1024, 440)
  g.fillStyle = 'rgba(255,255,255,0.55)'
  g.font = '600 26px IBM Plex Sans, IBM Plex Sans Arabic, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;(g as unknown as { letterSpacing: string }).letterSpacing = '14px'
  g.fillText(label, 512, 392)
  return tex(c)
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
