import * as THREE from 'three'
import type { SeatType } from '../domain/types'
import type { HallLayout, Placement } from './layout'
import { buildSeatGeometry } from './seatGeometry'
import { blobTexture, checkTexture, crossTexture, glowTexture, wheelchairTexture } from './textures'
import { PITCH, SEAT_W } from './layout'

const BASE: Record<SeatType, string> = { standard: '#736d68', premium: '#8d9299', couple: '#7a6e72' }
const COLOR_SELECTED = new THREE.Color('#e5423f')
const COLOR_RESERVED = new THREE.Color('#332c2b')
const COLOR_DISABLED = new THREE.Color('#241e1e')
const WHITE = new THREE.Color('#ffffff')

const _m = new THREE.Matrix4()
const _p = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _s = new THREE.Vector3()
const _flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))
const _id = new THREE.Quaternion()
const _c = new THREE.Color()

/**
 * All seats live in a handful of InstancedMeshes (one per tier + marks), so a
 * 150-seat hall costs ~9 draw calls. Per-seat motion is a damped scalar that
 * is only recomputed while something is animating.
 */
export class SeatsLayer {
  group = new THREE.Group()
  private meshes: Partial<Record<SeatType, THREE.InstancedMesh>> = {}
  private local: number[] = []
  private stripes: THREE.InstancedMesh | null = null
  private stripeLocal: number[] = []
  private checks: THREE.InstancedMesh
  private glows: THREE.InstancedMesh
  private crosses: THREE.InstancedMesh
  private blobs: THREE.InstancedMesh
  private wheel: THREE.InstancedMesh | null = null
  private wheelLocal: number[] = []
  private sel: Float32Array
  private selT: Float32Array
  private hov: Float32Array
  private hovT: Float32Array
  private dirtyAll = true
  private disposables: { dispose(): void }[] = []

  constructor(private layout: HallLayout, quality: 'high' | 'low') {
    const ps = layout.placements
    const n = ps.length
    this.sel = new Float32Array(n)
    this.selT = new Float32Array(n)
    this.hov = new Float32Array(n)
    this.hovT = new Float32Array(n)

    const types: SeatType[] = ['standard', 'premium', 'couple']
    for (const type of types) {
      const list = ps.filter((p) => p.seat.type === type)
      if (!list.length) continue
      const w = list[0].w
      const geo = buildSeatGeometry(type, w, quality)
      const mat = quality === 'high' ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0 }) : new THREE.MeshLambertMaterial({ color: '#ffffff' })
      const mesh = new THREE.InstancedMesh(geo, mat, list.length)
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.frustumCulled = false
      list.forEach((p, k) => (this.local[p.index] = k))
      this.meshes[type] = mesh
      this.group.add(mesh)
      this.disposables.push(geo, mat)
    }

    const prem = ps.filter((p) => p.seat.type === 'premium')
    if (prem.length) {
      const g = new THREE.BoxGeometry(SEAT_W * 0.5, 0.045, 0.1)
      const m = new THREE.MeshStandardMaterial({ color: '#d6d9dd', roughness: 0.35, metalness: 0.6, emissive: '#4a4d52', emissiveIntensity: 0.55 })
      this.stripes = new THREE.InstancedMesh(g, m, prem.length)
      this.stripes.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      this.stripes.frustumCulled = false
      prem.forEach((p, k) => (this.stripeLocal[p.index] = k))
      this.group.add(this.stripes)
      this.disposables.push(g, m)
    }

    const flatGeo = new THREE.PlaneGeometry(1, 1)
    this.disposables.push(flatGeo)
    const mk = (map: THREE.Texture, opts: THREE.MeshBasicMaterialParameters, cap: number) => {
      const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, ...opts })
      const mesh = new THREE.InstancedMesh(flatGeo, mat, Math.max(cap, 1))
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.count = 0
      this.disposables.push(mat, map)
      this.group.add(mesh)
      return mesh
    }
    this.blobs = mk(blobTexture(), { opacity: 0.8 }, n)
    this.blobs.renderOrder = 1
    this.glows = mk(glowTexture(), { blending: THREE.AdditiveBlending }, n)
    this.glows.renderOrder = 2
    this.checks = mk(checkTexture(), {}, n)
    this.checks.renderOrder = 3
    this.crosses = mk(crossTexture(), {}, n)
    this.crosses.renderOrder = 3

    const acc = ps.filter((p) => p.seat.accessible)
    if (acc.length) {
      this.wheel = mk(wheelchairTexture(), { opacity: 1 }, acc.length)
      this.wheel.renderOrder = 2
      acc.forEach((p, k) => (this.wheelLocal[p.index] = k))
      this.wheel.count = acc.length
    }

    // static marks: blobs for every seat, crosses written when statuses are applied
    ps.forEach((p, i) => {
      _p.set(p.x, p.y + 0.02, p.z + 0.05)
      _s.set(p.w * 1.3, 1.15, 1)
      _m.compose(_p, _flat, _s)
      this.blobs.setMatrixAt(i, _m)
    })
    this.blobs.count = n
    this.blobs.instanceMatrix.needsUpdate = true
    this.writeCrosses()
    this.disposables.push({ dispose: () => Object.values(this.meshes).forEach((m) => m?.dispose()) })
  }

  private writeCrosses() {
    let k = 0
    for (const p of this.layout.placements) {
      if (p.seat.status !== 'reserved') continue
      _p.set(p.x, p.y + 0.5, p.z - 0.06)
      _s.set(0.5, 0.5, 1)
      _m.compose(_p, _flat, _s)
      this.crosses.setMatrixAt(k++, _m)
    }
    this.crosses.count = k
    this.crosses.instanceMatrix.needsUpdate = true
  }

  setSelection(selected: ReadonlySet<string>, hoverId: string | null) {
    for (const p of this.layout.placements) {
      this.selT[p.index] = selected.has(p.seat.id) ? 1 : 0
      this.hovT[p.index] = p.seat.id === hoverId && p.seat.status === 'available' ? 1 : 0
    }
  }

  /** Advance animation. Returns true while still moving (caller keeps invalidating). */
  step(dt: number, instant = false): boolean {
    const k = instant ? 1 : 1 - Math.exp(-dt * 13)
    let moving = false
    const ps = this.layout.placements
    for (let i = 0; i < ps.length; i++) {
      const ds = this.selT[i] - this.sel[i]
      const dh = this.hovT[i] - this.hov[i]
      if (this.dirtyAll || Math.abs(ds) > 0.002 || Math.abs(dh) > 0.002) {
        this.sel[i] = Math.abs(ds) < 0.004 ? this.selT[i] : this.sel[i] + ds * k
        this.hov[i] = Math.abs(dh) < 0.004 ? this.hovT[i] : this.hov[i] + dh * k
        this.write(ps[i])
        if (this.sel[i] !== this.selT[i] || this.hov[i] !== this.hovT[i]) moving = true
      }
    }
    this.dirtyAll = false
    this.flushMarks()
    for (const m of Object.values(this.meshes)) {
      if (!m) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    if (this.stripes) this.stripes.instanceMatrix.needsUpdate = true
    if (this.wheel) {
      this.wheel.instanceMatrix.needsUpdate = true
      if (this.wheel.instanceColor) this.wheel.instanceColor.needsUpdate = true
    }
    return moving
  }

  private write(p: Placement) {
    const i = p.index
    const st = p.seat.status
    const sel = this.sel[i]
    const hov = this.hov[i]
    const ease = sel * sel * (3 - 2 * sel)
    const lift = ease * 0.2 + hov * 0.07
    const acc = !!p.seat.accessible
    const sy = acc ? 0.0001 : st === 'reserved' ? 0.8 : st === 'disabled' ? 0.34 : 1
    _p.set(p.x, p.y + lift, p.z)
    _s.set(1, sy, 1)
    _m.compose(_p, _id, _s)
    const mesh = this.meshes[p.seat.type]!
    const k = this.local[i]
    mesh.setMatrixAt(k, _m)
    if (st === 'available') {
      _c.set(BASE[p.seat.type]).lerp(COLOR_SELECTED, ease).lerp(WHITE, hov * 0.16)
    } else {
      _c.copy(st === 'reserved' ? COLOR_RESERVED : COLOR_DISABLED)
    }
    mesh.setColorAt(k, _c)
    if (acc && this.wheel) {
      const pulse = 1 + 0.18 * ease + 0.06 * hov
      _p.set(p.x, p.y + 0.035, p.z + 0.05)
      _s.set(1.15 * pulse, 1.15 * pulse, 1)
      _m.compose(_p, _flat, _s)
      const wk = this.wheelLocal[i]
      this.wheel.setMatrixAt(wk, _m)
      const dim = st === 'available' ? 1 : 0.3
      _c.setScalar(dim)
      this.wheel.setColorAt(wk, _c)
    }
    if (this.stripes && p.seat.type === 'premium') {
      _p.set(p.x, p.y + lift + (0.46 + 1.02 * sy) + 0.06 * sy, p.z + 0.5)
      _q.setFromEuler(new THREE.Euler(0.14, 0, 0))
      _s.set(1, 1, 1)
      _m.compose(_p, _q, _s)
      this.stripes.setMatrixAt(this.stripeLocal[i], _m)
    }
  }

  private flushMarks() {
    let kc = 0
    for (const p of this.layout.placements) {
      const e = this.sel[p.index]
      if (e < 0.02) continue
      const lift = e * e * (3 - 2 * e) * 0.2 + this.hov[p.index] * 0.07
      const top = p.seat.accessible ? 0.12 : p.seat.type === 'premium' ? 0.53 : 0.46
      _p.set(p.x, p.y + lift + top + 0.01, p.z - 0.06)
      _s.set(0.5 * e, 0.5 * e, 1)
      _m.compose(_p, _flat, _s)
      this.checks.setMatrixAt(kc, _m)
      _p.set(p.x, p.y + 0.03, p.z + 0.02)
      const gw = (p.w + 0.9) * (0.8 + 0.2 * e)
      _s.set(gw, 1.7 * e + 0.1, 1)
      _m.compose(_p, _flat, _s)
      this.glows.setMatrixAt(kc, _m)
      kc++
    }
    this.checks.count = kc
    this.glows.count = kc
    this.checks.instanceMatrix.needsUpdate = true
    this.glows.instanceMatrix.needsUpdate = true
  }

  /** Screen-space picking helper: world centre of a seat's cushion. */
  centre(p: Placement, out: THREE.Vector3) {
    return out.set(p.x, p.y + 0.55, p.z)
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose())
    this.checks.dispose()
    this.glows.dispose()
    this.crosses.dispose()
    this.blobs.dispose()
    this.stripes?.dispose()
    this.wheel?.dispose()
  }
}

export { PITCH }
