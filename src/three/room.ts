import * as THREE from 'three'
import type { HallClass, Movie } from '../domain/types'
import { AISLE_EXTRA, PITCH, RAKE, ROW_PITCH, type HallLayout } from './layout'
import { exitSign, screenTexture, textTexture } from './textures'

export interface RoomLabels {
  screen: string
  exit: string
  entrance: string
}

/** Per-class look so each hall type reads differently at a glance. */
const THEME: Record<HallClass, { strip: string; screenW: number; screenAspect: number; floor: string; speakers?: boolean; open?: boolean }> = {
  regular: { strip: '#8a5a3c', screenW: 0.82, screenAspect: 0.42, floor: '#241c1c' },
  vip: { strip: '#9a4a3a', screenW: 0.84, screenAspect: 0.42, floor: '#2a1d1d' },
  gold: { strip: '#c79a4b', screenW: 0.88, screenAspect: 0.44, floor: '#2b2118' },
  atmos: { strip: '#4f86c6', screenW: 0.88, screenAspect: 0.44, floor: '#1d1f24', speakers: true },
  max: { strip: '#9fb6d4', screenW: 0.94, screenAspect: 0.48, floor: '#1e1f22' },
  imax: { strip: '#e6edf7', screenW: 0.98, screenAspect: 0.56, floor: '#1a1b1e' },
  outdoor: { strip: '#d9a44a', screenW: 0.8, screenAspect: 0.5, floor: '#1f211c', open: true },
}

export interface Room {
  group: THREE.Group
  screenCenter: THREE.Vector3
  /** 1 = house lights on, 0 = show mode (dim). */
  setLightLevel: (level: number) => void
  dispose: () => void
}

const WALL_H = 9.4

export function buildRoom(layout: HallLayout, movie: Movie, labels: RoomLabels, quality: 'high' | 'low', hallClass: HallClass = 'regular', posterUrl?: string, onTexture?: () => void): Room {
  const theme = THEME[hallClass]
  const group = new THREE.Group()
  const disposables: { dispose(): void }[] = []
  const track = <T extends { dispose(): void }>(o: T) => (disposables.push(o), o)
  const std = (color: string) =>
    track(quality === 'high' ? new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0 }) : new THREE.MeshLambertMaterial({ color }))
  const W = layout.width
  const { zStart, zEnd, rows, maxY } = layout

  // ---- lights --------------------------------------------------------
  const ambient = new THREE.AmbientLight('#a9a4b3', 0.55)
  const hemi = new THREE.HemisphereLight('#c9d2ff', '#2a1b1b', 0.55)
  group.add(ambient, hemi)
  const key = new THREE.DirectionalLight('#ffe8d2', 1.15)
  key.position.set(4, 22, zEnd + 8)
  key.target.position.set(0, 0, (zStart + zEnd) / 2)
  group.add(key, key.target)
  const sw = Math.min(W - 1.2, W * theme.screenW)
  const sh = sw * theme.screenAspect
  const screenY = 1.7 + sh / 2
  const wash = new THREE.PointLight('#dfe6ff', 55, 46, 1.4)
  wash.position.set(0, screenY, 2.4)
  group.add(wash)

  // ---- floor: stage platform + stepped rake ------------------------------
  const floorMat = std(theme.floor)
  const front = new THREE.Mesh(new THREE.BoxGeometry(W, 0.6, rows[0].z - ROW_PITCH / 2 - zStart), floorMat)
  front.position.set(0, -0.3, (zStart + rows[0].z - ROW_PITCH / 2) / 2)
  group.add(front)
  track(front.geometry)
  const stepGeo = track(new THREE.BoxGeometry(W, 1, ROW_PITCH))
  const stepMat = std('#2a2121')
  for (const r of rows) {
    const h = r.y + 0.6
    const m = new THREE.Mesh(stepGeo, stepMat)
    m.scale.y = h
    m.position.set(0, r.y - h / 2, r.z)
    group.add(m)
  }
  const rear = new THREE.Mesh(new THREE.BoxGeometry(W, 0.6 + maxY, zEnd - (rows[rows.length - 1].z + ROW_PITCH / 2)), stepMat)
  rear.position.set(0, (maxY - 0.6) / 2, (zEnd + rows[rows.length - 1].z + ROW_PITCH / 2) / 2)
  group.add(rear)
  track(rear.geometry)

  // aisle step lights
  const lightGeo = track(new THREE.BoxGeometry(0.09, 0.03, 0.3))
  const lightMat = track(new THREE.MeshBasicMaterial({ color: '#b96a3c', toneMapped: false }))
  const lights = new THREE.InstancedMesh(lightGeo, lightMat, rows.length * 2)
  const _m = new THREE.Matrix4()
  const ax = PITCH * 0.5 + AISLE_EXTRA / 2 + 0.05
  rows.forEach((r, i) => {
    _m.makeTranslation(-ax, r.y + 0.03, r.z - ROW_PITCH / 2 + 0.28)
    lights.setMatrixAt(i * 2, _m)
    _m.makeTranslation(ax, r.y + 0.03, r.z - ROW_PITCH / 2 + 0.28)
    lights.setMatrixAt(i * 2 + 1, _m)
  })
  group.add(lights)

  // row labels (flat on the step, readable from behind the audience)
  const labelGeo = track(new THREE.PlaneGeometry(0.62, 0.62))
  for (const r of rows) {
    const tex = track(textTexture(r.label, { size: 76, color: '#cfc7bd' }))
    const mat = track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }))
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(labelGeo, mat)
      m.rotation.x = -Math.PI / 2
      m.position.set(side * (W / 2 - 0.7), r.y + 0.03, r.z)
      m.renderOrder = 2
      group.add(m)
    }
  }

  // ---- walls (single sided, normals face inward => invisible from outside) -
  const wallMat = track(new THREE.MeshStandardMaterial({ color: '#171212', roughness: 1, side: THREE.FrontSide }))
  const depth = zEnd - zStart
  const midZ = (zStart + zEnd) / 2
  const wallGeo = track(new THREE.PlaneGeometry(depth, WALL_H))
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(wallGeo, wallMat)
    w.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2
    w.position.set(side * (W / 2), WALL_H / 2 - 0.6, midZ)
    group.add(w)
  }
  const backGeo = track(new THREE.PlaneGeometry(W, WALL_H))
  const back = new THREE.Mesh(backGeo, wallMat)
  back.rotation.y = Math.PI
  back.position.set(0, WALL_H / 2 - 0.6, zEnd)
  group.add(back)
  const frontWall = new THREE.Mesh(backGeo, track(new THREE.MeshStandardMaterial({ color: '#0f0c0c', roughness: 1 })))
  frontWall.position.set(0, WALL_H / 2 - 0.6, zStart)
  group.add(frontWall)
  const ceil = new THREE.Mesh(track(new THREE.PlaneGeometry(W, depth)), track(new THREE.MeshStandardMaterial({ color: '#0c0a0a', roughness: 1 })))
  ceil.rotation.x = Math.PI / 2
  ceil.position.set(0, WALL_H - 0.6, midZ)
  if (!theme.open) group.add(ceil)
  if (theme.speakers) {
    const spGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16))
    const spMat = track(new THREE.MeshBasicMaterial({ color: '#8fb4e8', toneMapped: false }))
    const n = 6
    const sp = new THREE.InstancedMesh(spGeo, spMat, n * 4)
    let k = 0
    for (let i = 0; i < n; i++) for (const x of [-W * 0.3, -W * 0.1, W * 0.1, W * 0.3]) {
      _m.makeTranslation(x, WALL_H - 0.66, zStart + 2 + (i * (depth - 4)) / (n - 1))
      sp.setMatrixAt(k++, _m)
    }
    group.add(sp)
    disposables.push(sp)
  }

  // acoustic panels + wall wash strips
  const panelCount = Math.floor(depth / 2.6)
  const panelGeo = track(new THREE.BoxGeometry(0.16, 5.4, 1.5))
  const panelMat = std('#221b1a')
  const panels = new THREE.InstancedMesh(panelGeo, panelMat, panelCount * 2)
  const stripGeo = track(new THREE.BoxGeometry(0.05, 4.6, 0.07))
  const stripMat = track(new THREE.MeshBasicMaterial({ color: theme.strip, toneMapped: false }))
  const strips = new THREE.InstancedMesh(stripGeo, stripMat, panelCount * 2)
  for (let i = 0; i < panelCount; i++) {
    const z = zStart + 1.6 + i * 2.6
    for (const [j, side] of [-1, 1].entries()) {
      _m.makeTranslation(side * (W / 2 - 0.08), 3.3, z)
      panels.setMatrixAt(i * 2 + j, _m)
      _m.makeTranslation(side * (W / 2 - 0.05), 3.3, z + 1.3)
      strips.setMatrixAt(i * 2 + j, _m)
    }
  }
  group.add(panels, strips)

  // ---- screen (curved, concave toward the audience) ----------------------
  const R = 30
  const L = sw / R
  const cyl = track(new THREE.CylinderGeometry(R, R, sh, 48, 1, true, Math.PI - L / 2, L))
  const sTex = track(screenTexture(movie.art.hue, movie.art.accentHue, labels.screen, posterUrl, onTexture))
  sTex.wrapS = THREE.RepeatWrapping
  sTex.repeat.x = -1
  sTex.offset.x = 1
  const screen = new THREE.Mesh(cyl, track(new THREE.MeshBasicMaterial({ map: sTex, side: THREE.BackSide, toneMapped: false, color: '#e8e8e8' })))
  screen.position.set(0, screenY, R)
  group.add(screen)
  const frame = new THREE.Mesh(track(new THREE.BoxGeometry(sw + 0.5, sh + 0.5, 0.2)), std('#050404'))
  frame.position.set(0, screenY, -0.45)
  group.add(frame)
  // soft light spill on the stage floor
  const spill = new THREE.Mesh(track(new THREE.PlaneGeometry(sw * 0.9, 6)), track(new THREE.MeshBasicMaterial({ color: '#cdd6ff', transparent: true, opacity: 0.07, depthWrite: false, toneMapped: false })))
  spill.rotation.x = -Math.PI / 2
  spill.position.set(0, 0.02, 3.2)
  group.add(spill)

  // ---- entrance / exits on the back wall -------------------------------
  const doorMat = std('#0b0909')
  const doorGeo = track(new THREE.BoxGeometry(1.7, 3.3, 0.12))
  const doorY = maxY + 1.65
  const doors: [number, string][] = [[-(W / 2 - 1.5), labels.exit], [0, labels.entrance], [W / 2 - 1.5, labels.exit]]
  for (const [x, text] of doors) {
    const d = new THREE.Mesh(doorGeo, doorMat)
    d.position.set(x, doorY, zEnd - 0.07)
    group.add(d)
    const sTx = track(exitSign(text))
    const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(1.5, 0.56)), track(new THREE.MeshBasicMaterial({ map: sTx, toneMapped: false })))
    sign.rotation.y = Math.PI
    sign.position.set(x, doorY + 2.15, zEnd - 0.09)
    group.add(sign)
  }

  return {
    group,
    screenCenter: new THREE.Vector3(0, screenY, 0),
    setLightLevel(l: number) {
      const m = (off: number, on: number) => off + (on - off) * l
      ambient.intensity = m(0.1, 0.55)
      hemi.intensity = m(0.12, 0.55)
      key.intensity = m(0.22, 1.15)
      wash.intensity = m(95, 55)
      stripMat.color.set(theme.strip).multiplyScalar(m(0.35, 1))
      lightMat.color.set('#b96a3c').multiplyScalar(m(0.7, 1))
    },
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh) {
          const mat = m.material as THREE.Material & { map?: THREE.Texture }
          mat.map?.dispose()
        }
      })
      disposables.forEach((d) => d.dispose())
      lights.dispose()
      panels.dispose()
      strips.dispose()
    },
  }
}

export { RAKE }
