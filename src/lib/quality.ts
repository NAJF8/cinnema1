/** Capability probe. Cheap, synchronous, and conservative. */
export interface Capability {
  webgl: boolean
  tier: 'high' | 'low'
  /** Start on the 2D seat map instead of 3D. */
  preferMap: boolean
}

let cached: Capability | null = null

export function detectCapability(): Capability {
  if (cached) return cached
  let webgl = false
  try {
    const c = document.createElement('canvas')
    webgl = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    webgl = false
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const mem = nav.deviceMemory ?? 8
  const cores = nav.hardwareConcurrency ?? 8
  const saveData = !!nav.connection?.saveData
  const weak = mem <= 2 || cores <= 2 || saveData
  const mid = mem <= 4 || cores <= 4
  const q = new URLSearchParams(location.search).get('quality') // QA override: high | low | map
  cached = q === 'high' ? { webgl, tier: 'high', preferMap: !webgl } : q === 'low' ? { webgl, tier: 'low', preferMap: !webgl } : q === 'map' ? { webgl, tier: 'low', preferMap: true } : { webgl, tier: weak || mid ? 'low' : 'high', preferMap: !webgl || weak }
  return cached
}

export function useIsTouch(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
}
