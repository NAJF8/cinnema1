import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { SeatType } from '../domain/types'

function part(geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0) {
  geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(1, 1, 1)))
  return geo
}

/**
 * One merged geometry per seat tier so a whole tier is a single draw call.
 * Silhouettes differ by tier (not only colour): premium has a tall headrest
 * and wide arms, couple is a double sofa.
 */
export function buildSeatGeometry(type: SeatType, w: number, quality: 'high' | 'low'): THREE.BufferGeometry {
  const seg = quality === 'high' ? 3 : 1
  const parts: THREE.BufferGeometry[] = []
  const premium = type === 'premium'
  const backH = premium ? 1.02 : 0.78
  // pedestal
  parts.push(part(new THREE.BoxGeometry(w * 0.3, 0.26, 0.34), 0, 0.13, 0.12))
  // cushion
  parts.push(part(new RoundedBoxGeometry(w, premium ? 0.28 : 0.22, 0.82, seg, 0.07), 0, premium ? 0.38 : 0.34, -0.06))
  // backrest (leans back)
  parts.push(part(new RoundedBoxGeometry(w, backH, premium ? 0.26 : 0.2, seg, 0.09), 0, 0.46 + backH / 2 - 0.02, 0.4, 0.14))
  if (premium) {
    // footrest (recliner)
    parts.push(part(new RoundedBoxGeometry(w * 0.7, 0.08, 0.3, seg, 0.03), 0, 0.2, -0.58, -0.18))
    // headrest bump
    parts.push(part(new RoundedBoxGeometry(w * 0.5, 0.22, 0.2, seg, 0.08), 0, 0.46 + backH + 0.02, 0.5, 0.14))
  }
  // armrests
  const armW = premium ? 0.13 : 0.07
  const arms = type === 'couple' ? [-w / 2 + armW / 2, w / 2 - armW / 2] : [-w / 2 + armW / 2, w / 2 - armW / 2]
  for (const ax of arms) parts.push(part(new RoundedBoxGeometry(armW, premium ? 0.16 : 0.1, 0.66, seg, 0.03), ax, premium ? 0.62 : 0.58, -0.02))
  if (type === 'couple') parts.push(part(new RoundedBoxGeometry(0.06, 0.12, 0.6, seg, 0.03), 0, 0.5, -0.02)) // centre divider
  const merged = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false)
  parts.forEach((g) => g.dispose())
  merged.computeBoundingSphere()
  return merged
}
