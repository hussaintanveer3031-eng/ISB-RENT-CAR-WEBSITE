/**
 * Procedural 3D cars, one per body shape. Every panel, window and lamp is a patch of the same
 * mathematical body surface, so details always follow the bodywork and nothing has to be downloaded.
 * Units are metres. x runs front (+) to rear (-), y is up, z is the width.
 */
import * as THREE from 'three'

export type Shape = 'hatch' | 'sedan' | 'suv' | 'pickup' | 'van' | 'bus'
type Pts = [number, number][]

interface Spec {
  len: number
  width: number
  sill: number
  wheelR: number
  axles: [number, number]
  /** Bonnet, belt line and boot height along x. */
  deck: Pts
  /** Roof line along x: first and last points sit on the deck. */
  roof: Pts
  /** How far the cabin leans in at the roof, as a share of the half width. */
  lean: number
  /** Side windows as [x front, x rear]. */
  windows: [number, number][]
  doors: number[]
  lampY: [number, number]
  grilleY: [number, number]
  noseRound: number
  cladding?: boolean
  rails?: boolean
  bed?: [number, number]
}

export const SPECS: Record<Shape, Spec> = {
  sedan: {
    len: 4.66, width: 1.8, sill: 0.2, wheelR: 0.33, axles: [1.38, -1.34],
    deck: [[-2.33, 0.86], [-2.24, 1.0], [-1.7, 1.03], [-0.6, 0.97], [0.75, 0.93], [1.3, 0.88], [2.0, 0.76], [2.24, 0.66], [2.33, 0.54]],
    roof: [[-1.98, 1.0], [-1.55, 1.15], [-1.0, 1.35], [-0.45, 1.43], [0.05, 1.42], [0.45, 1.3], [0.85, 1.08], [1.12, 0.9]],
    lean: 0.27, windows: [[0.62, -0.16], [-0.24, -1.02], [-1.09, -1.42]], doors: [0.72, -0.2, -1.12],
    lampY: [0.6, 0.72], grilleY: [0.36, 0.6], noseRound: 0.36,
  },
  hatch: {
    len: 3.6, width: 1.62, sill: 0.2, wheelR: 0.29, axles: [1.14, -1.18],
    deck: [[-1.8, 0.9], [-1.74, 1.0], [-1.2, 1.0], [0.5, 0.94], [1.0, 0.92], [1.5, 0.82], [1.72, 0.7], [1.8, 0.56]],
    roof: [[-1.76, 0.98], [-1.66, 1.24], [-1.46, 1.44], [-0.9, 1.5], [-0.1, 1.5], [0.28, 1.41], [0.7, 1.14], [0.98, 0.93]],
    lean: 0.2, windows: [[0.5, -0.24], [-0.32, -1.04], [-1.12, -1.44]], doors: [0.62, -0.28, -1.1],
    lampY: [0.64, 0.8], grilleY: [0.36, 0.6], noseRound: 0.28,
  },
  suv: {
    len: 4.82, width: 1.92, sill: 0.34, wheelR: 0.4, axles: [1.44, -1.4],
    deck: [[-2.41, 1.02], [-2.36, 1.16], [-1.8, 1.18], [0.6, 1.13], [1.2, 1.12], [2.0, 1.04], [2.3, 0.94], [2.41, 0.76]],
    roof: [[-2.37, 1.14], [-2.26, 1.45], [-2.0, 1.72], [-1.3, 1.81], [-0.2, 1.82], [0.28, 1.71], [0.75, 1.4], [1.06, 1.14]],
    lean: 0.2, windows: [[0.56, -0.24], [-0.32, -1.16], [-1.26, -1.98]], doors: [0.72, -0.28, -1.2],
    lampY: [0.84, 0.97], grilleY: [0.54, 0.92], noseRound: 0.24, cladding: true, rails: true,
  },
  pickup: {
    len: 5.3, width: 1.88, sill: 0.36, wheelR: 0.4, axles: [1.68, -1.45],
    deck: [[-2.65, 1.08], [-2.62, 1.14], [-0.95, 1.14], [0.8, 1.12], [1.45, 1.11], [2.25, 1.03], [2.55, 0.92], [2.65, 0.76]],
    roof: [[-0.92, 1.12], [-0.82, 1.5], [-0.68, 1.74], [-0.2, 1.8], [0.4, 1.79], [0.72, 1.66], [1.1, 1.37], [1.36, 1.11]],
    lean: 0.2, windows: [[0.92, 0.14], [0.05, -0.66]], doors: [1.02, 0.1, -0.78],
    lampY: [0.84, 0.97], grilleY: [0.54, 0.92], noseRound: 0.24, cladding: true, bed: [-1.02, -2.54],
  },
  van: {
    len: 4.9, width: 1.78, sill: 0.26, wheelR: 0.34, axles: [1.5, -1.32],
    deck: [[-2.45, 1.05], [-2.42, 1.14], [0.9, 1.12], [1.95, 1.09], [2.26, 1.0], [2.41, 0.86], [2.45, 0.68]],
    roof: [[-2.43, 1.12], [-2.38, 1.7], [-2.24, 2.02], [-1.6, 2.1], [0.6, 2.09], [1.35, 1.98], [1.8, 1.56], [2.16, 1.03]],
    lean: 0.13, windows: [[1.6, 0.72], [0.6, -0.62], [-0.72, -2.1]], doors: [1.64, 0.66, -0.66],
    lampY: [0.72, 0.92], grilleY: [0.42, 0.68], noseRound: 0.2,
  },
  bus: {
    len: 7.0, width: 2.08, sill: 0.34, wheelR: 0.4, axles: [2.15, -1.95],
    deck: [[-3.5, 1.2], [-3.47, 1.3], [2.6, 1.28], [3.3, 1.22], [3.46, 1.06], [3.5, 0.8]],
    roof: [[-3.48, 1.28], [-3.44, 2.2], [-3.28, 2.52], [-2.6, 2.6], [2.5, 2.6], [2.95, 2.5], [3.2, 2.1], [3.4, 1.2]],
    lean: 0.08, windows: [[2.66, 1.9], [1.05, 0.02], [-0.06, -1.08], [-1.16, -2.18], [-2.26, -3.2]], doors: [1.84, 1.14],
    lampY: [0.72, 0.9], grilleY: [0.46, 0.68], noseRound: 0.16,
  },
}

/** Monotone cubic interpolation: smooth, and never overshoots the points it is given. */
function curve(p: Pts) {
  const n = p.length
  const d = p.slice(1).map((q, i) => (q[1] - p[i]![1]) / (q[0] - p[i]![0]))
  const m = p.map((_, i) => {
    if (i === 0) return d[0]!
    if (i === n - 1) return d[n - 2]!
    const a = d[i - 1]!, b = d[i]!
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (x: number) => {
    if (x <= p[0]![0]) return p[0]![1]
    if (x >= p[n - 1]![0]) return p[n - 1]![1]
    let i = 0
    while (x > p[i + 1]![0]) i++
    const h = p[i + 1]![0] - p[i]![0], t = (x - p[i]![0]) / h, t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * p[i]![1] + (t3 - 2 * t2 + t) * h * m[i]! + (3 * t2 - 2 * t3) * p[i + 1]![1] + (t3 - t2) * h * m[i + 1]!
  }
}

const lerp = THREE.MathUtils.lerp
const clamp = THREE.MathUtils.clamp

type Surf = (u: number, v: number, out: THREE.Vector3) => void

/** Turns a surface over u,v in 0..1 into a mesh geometry, optionally pushed out along its normal. */
function patch(f: Surf, nu: number, nv: number, lift = 0) {
  const pos: number[] = [], idx: number[] = []
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3()
  const e = 1e-3
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv
      f(u, v, p)
      if (lift) {
        f(Math.min(1, u + e), v, a); f(Math.max(0, u - e), v, b)
        f(u, Math.min(1, v + e), c); f(u, Math.max(0, v - e), d)
        const n = a.sub(b).cross(c.sub(d))
        if (n.lengthSq() > 1e-16) {
          n.normalize()
          // Always lift away from the middle of the car, whichever way the patch is wound.
          if (n.x * p.x * 0.3 + n.y * (p.y - 0.8) + n.z * p.z < 0) n.negate()
          p.addScaledVector(n, lift)
        }
      }
      pos.push(p.x, p.y, p.z)
      if (i < nu && j < nv) {
        const k = i * (nv + 1) + j
        idx.push(k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2)
      }
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export interface CarModel {
  group: THREE.Group
  wheels: THREE.Object3D[]
  setPaint(color: string): void
  dispose(): void
}

export function buildCar(shape: Shape, color = '#e9eaec'): CarModel {
  const s = SPECS[shape]
  const hl = s.len / 2, hw = s.width / 2
  const deck = curve(s.deck), roof = curve(s.roof)
  const roofX0 = s.roof[0]![0], roofX1 = s.roof[s.roof.length - 1]![0]
  const archR = s.wheelR * 1.17

  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.35, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#07090c', metalness: 0.2, roughness: 0.08, clearcoat: 0.6, envMapIntensity: 0.45, side: THREE.DoubleSide })
  const black = new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: 0.65, metalness: 0.2, side: THREE.DoubleSide })
  const seam = new THREE.MeshBasicMaterial({ color: '#08090a', side: THREE.DoubleSide })
  const chrome = new THREE.MeshStandardMaterial({ color: '#cfd3d8', roughness: 0.18, metalness: 1, side: THREE.DoubleSide })
  const lamp = new THREE.MeshPhysicalMaterial({ color: '#dfe8f2', emissive: '#dcebff', emissiveIntensity: 0.9, roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide })
  const tail = new THREE.MeshPhysicalMaterial({ color: '#7d0710', emissive: '#d00d1c', emissiveIntensity: 0.35, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide })
  const rubber = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.85 })
  const rim = new THREE.MeshStandardMaterial({ color: '#b9bec5', roughness: 0.25, metalness: 0.95 })
  const mats = [paint, glass, black, seam, chrome, lamp, tail, rubber, rim]

  const group = new THREE.Group()
  const geos: THREE.BufferGeometry[] = []
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = group) => {
    geos.push(g)
    const mesh = new THREE.Mesh(g, m)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }

  // Plan view: full width in the middle, rounded off towards the nose and tail.
  const plan = (x: number) => {
    const r = x > 0 ? s.noseRound : s.noseRound * 0.7
    const reach = x > 0 ? 1.0 : 0.7
    const t = clamp((Math.abs(x) - (hl - reach)) / reach, 0, 1)
    return hw * (1 - r * Math.pow(t, 2.6))
  }
  const arch = (x: number) => {
    let y = s.sill + 0.05 * Math.pow(clamp((Math.abs(x) - hl + 0.5) / 0.5, 0, 1), 2)
    for (const ax of s.axles) {
      const dx = x - ax
      if (Math.abs(dx) < archR) y = Math.max(y, s.wheelR + Math.sqrt(archR * archR - dx * dx))
    }
    return y
  }
  /** Half width of the lower body at x and height y: widest at the shoulder, tucked in at the sill. */
  const side = (x: number, y: number) => {
    const top = deck(x), k = clamp((y - s.sill) / (top - s.sill), 0, 1)
    const swell = 1 - 0.075 * Math.pow(1 - k, 2.2) - 0.05 * Math.pow(k, 7)
    let flare = 0
    for (const ax of s.axles) flare += 0.022 * Math.exp(-Math.pow((x - ax) / (archR * 1.15), 4)) * (1 - k * 0.8)
    const crease = 0.008 * Math.exp(-Math.pow((k - 0.72) / 0.05, 2))
    return plan(x) * swell + flare + crease
  }
  const EDGE = 0.07 // radius of the shoulder between the flank and the deck

  // Columns are packed densely around the wheel arches so their edge stays a clean circle.
  const xs: number[] = []
  for (let i = 0; i <= 150; i++) xs.push(lerp(-hl, hl, i / 150))
  for (const ax of s.axles) for (let i = 0; i <= 40; i++) xs.push(ax + archR * Math.cos((i / 40) * Math.PI) * 0.9999)
  xs.sort((a, b) => a - b)
  // Slivers would give the paint uneven reflections.
  for (let i = xs.length - 2; i > 0; i--) if (xs[i + 1]! - xs[i]! < 0.006) xs.splice(i, 1)
  const col = (u: number) => {
    const f = u * (xs.length - 1), i = Math.min(xs.length - 2, Math.floor(f))
    return lerp(xs[i]!, xs[i + 1]!, f - i)
  }

  const flank = (sg: number): Surf => (u, v, o) => {
    const x = col(u), b = arch(x), t = deck(x) - EDGE
    const y = lerp(Math.min(b, t), t, v)
    o.set(x, y, sg * side(x, y))
  }
  /** Height of the deck at w (-1..1 across the car): slightly crowned, with rounded shoulders. */
  const deckY = (x: number, w: number) => {
    const a = Math.abs(w), round = clamp((a - 0.86) / 0.14, 0, 1)
    return deck(x) - EDGE * (1 - Math.sqrt(1 - round * round)) + 0.035 * (1 - a * a)
  }
  const top = (x: number, w: number, o: THREE.Vector3) => {
    o.set(x, deckY(x, w), w * side(x, deck(x) - EDGE))
  }
  for (const sg of [1, -1]) add(patch(flank(sg), xs.length - 1, 22), paint)
  const bed = s.bed
  if (bed) {
    add(patch((u, v, o) => top(lerp(bed[0] + 0.02, hl, u), lerp(-1, 1, v), o), 90, 40), paint)
    add(patch((u, v, o) => top(lerp(-hl, bed[1], u), lerp(-1, 1, v), o), 6, 40), paint)
    for (const sg of [1, -1]) add(patch((u, v, o) => top(lerp(bed[1], bed[0] + 0.02, u), sg * lerp(0.84, 1, v), o), 40, 12), paint)
    const inner = new THREE.BoxGeometry(bed[0] - bed[1], 0.46, hw * 1.68)
    inner.scale(-1, 1, 1)
    // The lid of the inverted box is dropped so the load bed is open from above.
    inner.clearGroups()
    const keep = Array.from(inner.index!.array).filter((_, i) => i < 12 || i >= 18)
    inner.setIndex(keep)
    add(inner, black).position.set((bed[0] + bed[1]) / 2, deck(-1.8) - 0.22, 0)
  } else add(patch((u, v, o) => top(lerp(-hl, hl, u), lerp(-1, 1, v), o), 110, 40), paint)

  // Nose and tail: the end section is closed with a gently domed cap.
  const cap = (e: number): Surf => (u, v, o) => {
    const x = e * hl, yB = arch(x)
    const w = lerp(-1, 1, u), y = lerp(yB, deckY(x, w), v)
    const dome = 0.1 * (1 - Math.pow(Math.abs(w), 3)) * (1 - Math.pow(Math.abs(v * 2 - 1), 4))
    o.set(x + e * dome, y, w * side(x, Math.min(y, deck(x) - EDGE)))
  }
  for (const e of [1, -1]) add(patch(cap(e), 40, 18), paint)

  // Cabin
  const cabin = (x: number, w: number, o: THREE.Vector3, h: number) => {
    // h: 0 at the belt line, 1 where the roof starts to turn over; w: across the roof.
    const yB = deck(x) - EDGE - 0.01, yR = Math.max(roof(x), yB + 0.001), H = yR - yB
    const full = (roof(x) - deck(x)) / 0.4
    const zB = side(x, deck(x) - EDGE) * 0.985
    const zR = zB * (1 - s.lean * clamp(full, 0, 1.15))
    const R = Math.min(0.1, H * 0.35)
    if (h < 1) o.set(x, lerp(yB, yR - R, h), lerp(zB, zR, Math.pow(h, 1.25)) * Math.sign(w))
    else {
      const a = Math.abs(w), rr = clamp((a - 0.86) / 0.14, 0, 1)
      o.set(x, yR - R * (1 - Math.sqrt(1 - rr * rr)) + 0.03 * (1 - a * a), w * zR)
    }
  }
  const rx = (u: number) => lerp(roofX0, roofX1, 0.5 - 0.5 * Math.cos(Math.PI * u))
  for (const sg of [1, -1]) add(patch((u, v, o) => cabin(rx(u), sg, o, v * 0.9999), 80, 12), paint)
  add(patch((u, v, o) => cabin(rx(u), lerp(-1, 1, v), o, 1), 80, 36), paint)

  // Screens follow the slope of the roof line at each end.
  const slope = (hi: number, end: number): [number, number] => {
    const y0 = deck(end), y1 = Math.max(...s.roof.map((q) => q[1]))
    const at = (k: number) => {
      const target = lerp(y0, y1, k)
      let a = hi, b = end
      for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (roof(m) > target) a = m; else b = m }
      return (a + b) / 2
    }
    return [at(0.93), at(shape === 'bus' || shape === 'van' ? 0.12 : 0.1)]
  }
  const mid = (roofX0 + roofX1) / 2
  const [wsT, wsB] = slope(mid, roofX1), [rsT, rsB] = slope(mid, roofX0)
  add(patch((u, v, o) => cabin(lerp(wsT, wsB, u), lerp(-0.9, 0.9, v), o, 1), 30, 30, 0.006), glass)
  add(patch((u, v, o) => cabin(lerp(rsT, rsB, u), lerp(-0.86, 0.86, v), o, 1), 30, 30, 0.006), glass)

  // Side glass, with the lower edge held level and the upper edge following the roof.
  const flankPatch = (sg: number, x0: number, x1: number, y0: (x: number) => number, y1: (x: number) => number): Surf => (u, v, o) => {
    const x = lerp(x0, x1, u), y = lerp(y0(x), y1(x), v)
    o.set(x, y, sg * side(x, y))
  }
  for (const sg of [1, -1]) {
    for (const [a, b] of s.windows)
      add(patch((u, v, o) => {
        const x = lerp(a, b, u), H = roof(x) - deck(x)
        const lo = 0.1, hi = H < 0.16 ? 0.12 : 0.93
        cabin(x, sg, o, lerp(lo, hi, v))
      }, 24, 10, 0.006), glass)

    const yLow = (x: number) => Math.max(arch(x) + 0.02, s.sill + 0.07), yHigh = (x: number) => deck(x) - EDGE - 0.01
    for (const d of s.doors) add(patch(flankPatch(sg, d - 0.005, d + 0.005, yLow, yHigh), 1, 24, 0.003), seam)
    const dA = s.doors[0]!, dB = s.doors[s.doors.length - 1]!
    add(patch(flankPatch(sg, dB, dA, () => s.sill + 0.07, () => s.sill + 0.08), 40, 1, 0.003), seam)
    for (let i = 1; i < s.doors.length; i++) {
      const x = s.doors[i]! + 0.1, y = deck(x) - 0.17
      add(patch(flankPatch(sg, x, x + 0.18, () => y, () => y + 0.028), 8, 3, 0.018), shape === 'bus' ? black : chrome)
    }
    // Sill, plus black wheel-arch cladding on the tall shapes.
    add(patch(flankPatch(sg, s.axles[1] + archR + 0.02, s.axles[0] - archR - 0.02, () => s.sill, () => s.sill + (s.cladding ? 0.09 : 0.05)), 40, 3, 0.006), black)
    for (const ax of s.axles) {
      const w = s.cladding ? 0.065 : 0.014
      add(patch((u, v, o) => {
        const a = lerp(-0.12, Math.PI + 0.12, u), r = archR + w * v
        const x = ax + Math.cos(a) * r, y = Math.max(s.sill, s.wheelR + Math.sin(a) * r)
        o.set(x, y, sg * side(x, y))
      }, 48, 3, 0.008), s.cladding ? black : paint)
    }
    // Head and tail lamps wrap from the flank round to the nose and tail.
    const [l0, l1] = s.lampY
    const tall = shape === 'van' || shape === 'bus'
    const wrap = (e: number, w0: number, reach: number, y0: number, y1: number, lift: number, m: THREE.Material, taper = 0.45) => {
      const capF = cap(e)
      add(patch((u, v, o) => {
        // u < .5 runs along the flank, u > .5 across the end cap.
        const k = Math.abs(u * 2 - 1), shrink = u < 0.5 ? 1 - taper * k : 1 - taper * 0.35 * k
        const y = lerp(lerp(y0, y1, 1 - shrink), y1, v)
        if (u < 0.5) { const x = e * (hl - reach * (1 - u * 2)); o.set(x, y, sg * side(x, Math.min(y, deck(x) - EDGE))) }
        else { const x = e * hl, yB = arch(x), ww = sg * lerp(1, w0, u * 2 - 1); capF(0.5 + 0.5 * ww, clamp((y - yB) / (deckY(x, ww) - yB), 0, 1), o) }
        o.x += e * lift * (0.4 + 0.6 * u); o.z += sg * lift * (1.2 - u)
      }, 28, 6), m)
    }
    const noseTop = deck(hl) - EDGE * 0.4
    const y1 = Math.min(l1, noseTop - 0.01), y0 = Math.min(l0, y1 - 0.1)
    wrap(1, 0.52, tall ? 0.12 : 0.34, y0, y1, 0.012, black, 0.4)
    wrap(1, 0.58, tall ? 0.1 : 0.29, y0 + 0.025, y1 - 0.02, 0.02, lamp, 0.55)
    const tTop = deck(-hl) - EDGE * 0.4 - 0.02
    const tH = tall ? 0.36 : shape === 'suv' || shape === 'pickup' || shape === 'hatch' ? 0.22 : 0.13
    wrap(-1, tall || shape === 'pickup' ? 0.86 : 0.5, tall ? 0.05 : 0.2, tTop - tH, tTop, 0.014, tail, 0.35)

    // Mirrors
    const mx = s.windows[0]![0] + (tall ? 0.12 : -0.02), my = deck(mx) + 0.05
    const mirror = new THREE.SphereGeometry(1, 20, 14)
    mirror.scale(0.075, shape === 'bus' ? 0.16 : 0.075, 0.12)
    add(mirror, shape === 'bus' ? black : paint).position.set(mx, my + 0.03, sg * (side(mx, deck(mx) - EDGE) + 0.1))
    const arm = new THREE.BoxGeometry(0.05, 0.03, 0.14)
    add(arm, black).position.set(mx, my - 0.02, sg * side(mx, deck(mx) - EDGE))

    if (s.rails)
      add(patch((u, v, o) => {
        const x = lerp(-1.75, 0.12, u), a = v * Math.PI * 2, q = new THREE.Vector3()
        cabin(x, sg * 0.84, q, 1)
        const h = 0.05 * Math.min(1, Math.min(u, 1 - u) * 14)
        o.set(x, q.y + h + 0.014 * Math.sin(a), q.z + 0.018 * Math.cos(a))
      }, 40, 8), black)
  }

  // Front and rear faces
  const face = (e: number, w: number, y0: number, y1: number, lift: number, m: THREE.Material, pinch = 0) => {
    const f = cap(e), x = e * hl, yB = arch(x)
    add(patch((u, v, o) => {
      const y = lerp(y0, y1, v), ww = w * (1 - pinch * (1 - v))
      const w1 = lerp(-ww, ww, u)
      f(0.5 + 0.5 * w1, clamp((y - yB) / (deckY(x, w1) - yB), 0, 1), o)
      o.x += e * lift
    }, 30, 6), m)
  }
  const [g0, g1] = s.grilleY
  const gTop = Math.min(g1, deck(hl) - EDGE * 0.4 - 0.01)
  face(1, 0.5, g0, gTop, 0.01, black, -0.25)
  const bars = s.cladding ? 4 : 3
  for (let i = 0; i < bars; i++) { const y = lerp(g0 + 0.05, gTop - 0.035, i / (bars - 1)); face(1, 0.46, y, y + 0.014, 0.02, chrome) }
  face(1, 0.82, s.sill + 0.03, g0 - 0.04, 0.012, black, 0.15)
  face(-1, 0.84, s.sill + 0.03, s.sill + 0.15, 0.012, black, 0.12)
  face(-1, 0.26, s.sill + 0.24, s.sill + 0.35, 0.012, chrome)
  face(1, 0.24, g0 - 0.02, g0 + 0.07, 0.03, chrome)
  if (shape !== 'sedan') face(-1, 0.83, s.sill + 0.17, s.sill + 0.176, 0.006, seam)

  // Underbody and wheel wells
  const under = new THREE.BoxGeometry(s.len * 0.94, 0.22, hw * 1.35)
  add(under, black).position.set(0, s.sill + 0.13, 0)
  const wellR = archR * 0.995
  for (const ax of s.axles) {
    const well = new THREE.CylinderGeometry(wellR, wellR, s.width * 0.93, 40, 1, true, -Math.PI / 2, Math.PI)
    well.rotateX(Math.PI / 2)
    well.rotateZ(Math.PI)
    add(well, black).position.set(ax, s.wheelR, 0)
  }

  // Wheels
  const wheels: THREE.Object3D[] = []
  const wW = s.wheelR * 0.62, rr = s.wheelR * 0.7
  const prof = [[rr, -0.5], [s.wheelR * 0.93, -0.5], [s.wheelR, -0.36], [s.wheelR, 0.36], [s.wheelR * 0.93, 0.5], [rr, 0.5]].map(([r, h]) => new THREE.Vector2(r, h! * wW))
  const tyreG = new THREE.LatheGeometry(prof, 56); tyreG.rotateX(Math.PI / 2)
  const barrelG = new THREE.CylinderGeometry(rr, rr, wW * 0.98, 48, 1, true); barrelG.rotateX(Math.PI / 2)
  const discG = new THREE.CylinderGeometry(rr * 0.98, rr * 0.98, 0.02, 40); discG.rotateX(Math.PI / 2)
  const lipG = new THREE.TorusGeometry(rr * 0.98, 0.012, 10, 56)
  const hubG = new THREE.CylinderGeometry(rr * 0.2, rr * 0.24, 0.05, 28); hubG.rotateX(Math.PI / 2)
  const spokeShape = new THREE.Shape()
  spokeShape.moveTo(-0.022, rr * 0.1); spokeShape.lineTo(-0.032, rr * 0.97); spokeShape.lineTo(0.032, rr * 0.97); spokeShape.lineTo(0.022, rr * 0.1)
  const spokeG = new THREE.ExtrudeGeometry(spokeShape, { depth: 0.022, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 2 })
  const steel = shape === 'van' || shape === 'bus'
  for (const ax of s.axles)
    for (const sg of [1, -1]) {
      const w = new THREE.Group()
      add(tyreG, rubber, w); add(barrelG, black, w)
      add(discG, steel ? rim : black, w).position.z = sg * wW * 0.12
      add(lipG, rim, w).position.z = sg * wW * 0.49
      add(hubG, rim, w).position.z = sg * wW * 0.36
      const n = steel ? 6 : 10
      for (let i = 0; i < n; i++) {
        const k = add(spokeG, steel ? black : rim, w)
        k.rotation.z = steel ? (i / n) * Math.PI * 2 : (Math.floor(i / 2) / 5) * Math.PI * 2 + (i % 2 ? 0.17 : -0.17)
        k.position.z = sg * wW * (steel ? 0.13 : 0.32) - 0.011
        if (steel) k.scale.set(1.1, 0.8, 1)
      }
      w.position.set(ax, s.wheelR, sg * (hw - wW * 0.5 - 0.015))
      wheels.push(w)
      group.add(w)
    }

  return {
    group, wheels,
    setPaint: (c) => paint.color.set(c),
    dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()) },
  }
}
