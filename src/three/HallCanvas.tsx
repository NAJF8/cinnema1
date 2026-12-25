import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { HallClass, Movie, Seat } from '../domain/types'
import { computeLayout, type HallLayout } from './layout'
import { posterFor } from '../components/Art'
import { buildRoom, type RoomLabels } from './room'
import { SeatsLayer } from './seatsLayer'

export type CameraCmd = { type: 'overview' | 'seat'; seatId?: string; nonce: number }

export interface HallCanvasProps {
  seats: Seat[]
  movie: Movie
  selected: ReadonlySet<string>
  activeId: string | null
  quality: 'high' | 'low'
  houseLights: boolean
  hallClass: HallClass
  labels: RoomLabels
  cmd: CameraCmd
  calloutRef: RefObject<HTMLDivElement | null>
  onPick: (seatId: string, pointerType: string) => void
  onHover: (seatId: string | null) => void
  onContextLost: () => void
}

const BG = new THREE.Color('#070606')
const VFOV = 40
const SEAT_FOV = 72

export default function HallCanvas(props: HallCanvasProps) {
  const high = props.quality === 'high'
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, high ? 2 : 1.25]}
      camera={{ fov: VFOV, near: 0.05, far: 220, position: [0, 14, 40] }}
      gl={{ antialias: high, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl, scene }) => {
        scene.background = BG
        scene.fog = new THREE.Fog(BG, 38, 95)
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          props.onContextLost()
        })
      }}
      aria-hidden
    >
      <Scene {...props} />
    </Canvas>
  )
}

function Scene({ seats, movie, selected, activeId, quality, houseLights, hallClass, labels, cmd, calloutRef, onPick, onHover }: HallCanvasProps) {
  const { camera, gl, invalidate, size } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const layout = useMemo<HallLayout>(() => computeLayout(seats), [seats])
  const layer = useMemo(() => new SeatsLayer(layout, quality), [layout, quality])
  const room = useMemo(() => buildRoom(layout, movie, labels, quality, hallClass, posterFor(movie.id), () => invalidate()), [layout, movie, labels, quality, hallClass, invalidate])
  useEffect(() => () => layer.dispose(), [layer])
  useEffect(() => () => room.dispose(), [room])

  const controlsRef = useRef<OrbitControls | null>(null)
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; fov: number } | null>(null)
  const animating = useRef(true)
  const interacted = useRef(false)
  const mode = useRef<'overview' | 'seat'>('overview')
  const hoverRef = useRef<string | null>(null)
  const activeRef = useRef<string | null>(null)
  const selRef = useRef(selected)
  const lightCur = useRef(1)
  const lightTarget = useRef(1)
  const handlers = useRef({ onPick, onHover })
  handlers.current = { onPick, onHover }

  useEffect(() => {
    lightTarget.current = houseLights ? 1 : 0
    invalidate()
  }, [houseLights, invalidate])
  useEffect(() => {
    room.setLightLevel(lightCur.current)
    invalidate()
  }, [room, invalidate])

  // ---- default framing, derived from hall size and viewport aspect ------
  const frame = useMemo(() => {
    const aspect = Math.max(size.width / Math.max(size.height, 1), 0.2)
    const portrait = aspect < 0.9
    const phi = THREE.MathUtils.degToRad(portrait ? 68 : 42)
    const vf = THREE.MathUtils.degToRad(VFOV)
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect)
    const zs = layout.placements.map((p) => p.z)
    const zMin = Math.min(...zs) - 0.8
    const zMax = Math.max(...zs) + 0.8
    const halfW = (layout.width - 3.2) / 2 + (portrait ? 0.15 : 0.5)
    const target = new THREE.Vector3(0, layout.maxY * 0.8, (zMin + zMax) / 2 - 2.6)
    const halfD = ((zMax - zMin) / 2) * Math.sin(phi) + layout.maxY * 0.5 * Math.cos(phi) + 2.2
    const nearOffset = (zMax - target.z) * Math.cos(phi)
    const d = Math.max(halfW / Math.tan(hf / 2) + nearOffset, halfD / Math.tan(vf / 2)) * (portrait ? 0.97 : 1.05)
    const dFinal = Math.max(d, portrait ? 12 : 16)
    const dir = new THREE.Vector3(0, Math.sin(phi), Math.cos(phi))
    return { target, d: dFinal, dir }
  }, [layout, size.width, size.height])

  const overviewGoal = (scale = 1) => ({
    pos: frame.target.clone().addScaledVector(frame.dir, frame.d * scale),
    target: frame.target.clone(),
    fov: VFOV,
  })

  // ---- controls ----------------------------------------------------------
  useEffect(() => {
    const c = new OrbitControls(cam, gl.domElement)
    c.enableDamping = true
    c.dampingFactor = 0.09
    c.rotateSpeed = 0.7
    c.zoomSpeed = 0.9
    c.screenSpacePanning = true
    c.minPolarAngle = THREE.MathUtils.degToRad(12)
    c.maxPolarAngle = THREE.MathUtils.degToRad(84)
    c.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }
    c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
    const stop = () => {
      goal.current = null
      interacted.current = true
      invalidate()
    }
    c.addEventListener('start', stop)
    c.addEventListener('change', () => invalidate())
    controlsRef.current = c
    return () => {
      c.dispose()
      controlsRef.current = null
    }
  }, [cam, gl, invalidate])

  // Limits follow hall size
  useEffect(() => {
    const c = controlsRef.current
    if (!c) return
    c.minDistance = 3.2
    c.maxDistance = frame.d * 1.7
  }, [frame.d])

  // ---- initial camera: pull in from further back --------------------------
  const intro = useRef(true)
  useEffect(() => {
    const c = controlsRef.current
    if (!c) return
    if (intro.current) {
      intro.current = false
      const g = overviewGoal(1.0)
      const from = overviewGoal(1.5)
      from.pos.x += frame.d * 0.35
      from.pos.y += frame.d * 0.22
      cam.position.copy(from.pos)
      c.target.copy(from.target)
      goal.current = g
    } else if (!interacted.current && mode.current === 'overview') {
      const g = overviewGoal()
      cam.position.copy(g.pos)
      c.target.copy(g.target)
    }
    cam.updateProjectionMatrix()
    animating.current = true
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame])

  // ---- camera commands --------------------------------------------------------
  useEffect(() => {
    const c = controlsRef.current
    if (!c || cmd.nonce === 0) return
    if (cmd.type === 'overview') {
      mode.current = 'overview'
      c.enabled = true
      c.rotateSpeed = 0.7
      c.enableZoom = true
      c.enablePan = true
      c.minDistance = 3.2
      c.maxDistance = frame.d * 1.7
      c.minPolarAngle = THREE.MathUtils.degToRad(12)
      c.maxPolarAngle = THREE.MathUtils.degToRad(84)
      interacted.current = false
      goal.current = overviewGoal()
    } else {
      const p = layout.placements.find((q) => q.seat.id === cmd.seatId)
      if (!p) return
      mode.current = 'seat'
      // First-person: orbit around a point a hair in front of the eye, inverted => look around.
      const eye = new THREE.Vector3(p.x, p.y + (p.seat.accessible ? 1.2 : 1.55), p.z + 0.3)
      const look = room.screenCenter.clone().setX(p.x * 0.35)
      const fwd = look.clone().sub(eye).normalize()
      c.enabled = true
      c.enableZoom = false
      c.enablePan = false
      c.rotateSpeed = -0.55
      c.minDistance = 0.001
      c.maxDistance = frame.d * 1.7 // tightened once the camera arrives
      c.minPolarAngle = THREE.MathUtils.degToRad(58)
      c.maxPolarAngle = THREE.MathUtils.degToRad(118)
      goal.current = { pos: eye, target: eye.clone().addScaledVector(fwd, 0.1), fov: SEAT_FOV }
    }
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmd.nonce])

  // ---- selection / hover state into the instanced layer ------------------------
  useEffect(() => {
    selRef.current = selected
    layer.setSelection(selected, hoverRef.current)
    animating.current = true
    invalidate()
  }, [selected, layer, invalidate])

  useEffect(() => {
    activeRef.current = activeId
    invalidate()
  }, [activeId, invalidate])

  // ---- picking: nearest seat in screen space, forgiving on touch ------------------
  useEffect(() => {
    const el = gl.domElement
    const v = new THREE.Vector3()
    const pick = (clientX: number, clientY: number, radius: number) => {
      const r = el.getBoundingClientRect()
      const px = clientX - r.left
      const py = clientY - r.top
      cam.updateMatrixWorld()
      let best: Seat | null = null
      let bestD = radius * radius
      let bestDepth = Infinity
      for (const p of layout.placements) {
        layer.centre(p, v).project(cam)
        if (v.z > 1) continue
        const sx = (v.x * 0.5 + 0.5) * r.width
        const sy = (-v.y * 0.5 + 0.5) * r.height
        const dd = (sx - px) ** 2 + (sy - py) ** 2
        // seat's own on-screen half-size makes big (near) seats easier to hit
        if (dd < bestD || (Math.abs(dd - bestD) < 4 && v.z < bestDepth)) {
          bestD = dd
          bestDepth = v.z
          best = p.seat
        }
      }
      return best
    }
    let down: { x: number; y: number; t: number; id: number } | null = null
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }
    }
    const onUp = (e: PointerEvent) => {
      if (!down || down.id !== e.pointerId) return
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      const dt = performance.now() - down.t
      down = null
      if (moved > 9 || dt > 650) return
      const seat = pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 22 : 30)
      if (!seat) return
      handlers.current.onPick(seat.id, e.pointerType)
      // gently re-centre if the seat is close to the viewport edge
      if (mode.current === 'overview' && seat.status === 'available') {
        const p = layout.placements.find((q) => q.seat.id === seat.id)!
        layer.centre(p, v)
        const w = v.clone()
        w.project(cam)
        if (Math.abs(w.x) > 0.8 || Math.abs(w.y) > 0.78) {
          const c = controlsRef.current!
          const shift = v.clone().sub(c.target).multiplyScalar(0.45)
          goal.current = { pos: cam.position.clone().add(shift), target: c.target.clone().add(shift), fov: VFOV }
          invalidate()
        }
      }
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons !== 0) return
      const seat = pick(e.clientX, e.clientY, 20)
      const id = seat?.id ?? null
      if (id !== hoverRef.current) {
        hoverRef.current = id
        el.style.cursor = seat && seat.status === 'available' ? 'pointer' : seat ? 'not-allowed' : 'grab'
        layer.setSelection(selRef.current, id)
        animating.current = true
        handlers.current.onHover(id)
        invalidate()
      }
    }
    const onLeave = () => {
      if (hoverRef.current) {
        hoverRef.current = null
        layer.setSelection(selRef.current, null)
        animating.current = true
        handlers.current.onHover(null)
        invalidate()
      }
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    el.style.cursor = 'grab'
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [gl, cam, layout, layer, invalidate])

  // ---- frame loop (only runs while something changes) -------------------------------
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const box = useMemo(
    () => new THREE.Box3(new THREE.Vector3(-layout.width / 2, 0, layout.zStart), new THREE.Vector3(layout.width / 2, 5, layout.zEnd)),
    [layout],
  )
  useFrame((_, dt) => {
    const c = controlsRef.current
    if (!c) return
    const g = goal.current
    if (g) {
      const k = 1 - Math.exp(-Math.min(dt, 0.05) * 3.6)
      cam.position.lerp(g.pos, k)
      c.target.lerp(g.target, k)
      if (Math.abs(cam.fov - g.fov) > 0.02) {
        cam.fov += (g.fov - cam.fov) * k
        cam.updateProjectionMatrix()
      }
      if (cam.position.distanceToSquared(g.pos) < 0.0004 && c.target.distanceToSquared(g.target) < 0.0004 && Math.abs(cam.fov - g.fov) < 0.05) {
        cam.position.copy(g.pos)
        c.target.copy(g.target)
        cam.fov = g.fov
        cam.updateProjectionMatrix()
        goal.current = null
        if (mode.current === 'seat') c.maxDistance = 0.4
      }
      invalidate()
    }
    c.target.clamp(box.min, box.max)
    if (c.update(dt)) invalidate()
    if (Math.abs(lightCur.current - lightTarget.current) > 0.003) {
      lightCur.current += (lightTarget.current - lightCur.current) * (1 - Math.exp(-dt * 7))
      room.setLightLevel(lightCur.current)
      invalidate()
    }

    if (animating.current) {
      animating.current = layer.step(dt)
      if (animating.current) invalidate()
    }

    // callout follows its seat
    const el = calloutRef.current
    const id = activeRef.current
    if (el) {
      const p = id ? layout.placements.find((q) => q.seat.id === id) : null
      if (p) {
        layer.centre(p, tmp)
        tmp.y += 0.5 + (selRef.current.has(p.seat.id) ? 0.22 : 0)
        tmp.project(cam)
        const visible = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05
        el.style.visibility = visible ? 'visible' : 'hidden'
        el.style.left = `${(tmp.x * 0.5 + 0.5) * size.width}px`
        el.style.top = `${(-tmp.y * 0.5 + 0.5) * size.height}px`
      } else {
        el.style.visibility = 'hidden'
      }
    }
  })

  return (
    <>
      <primitive object={room.group} />
      <primitive object={layer.group} />
    </>
  )
}
