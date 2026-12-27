/**
 * Shows a turntable set on a canvas: one finished picture at a time, the closest to the angle the car is at. Pictures are
 * unpacked away from the main thread and just before they are needed, so turning the car never holds up the page.
 */
export interface Painter {
  load(order: number[]): void
  /** True once this picture has arrived, or has failed to. */
  tried(i: number): boolean
  /** Shows the car at this position, going at `v` pictures a millisecond. */
  draw(at: number, v: number): void
  stop(): void
}

const AHEAD = 16 // pictures unpacked in the direction of the turn
const KEEP = 24 // unpacked pictures kept near the car, on top of the real photos, one in every `stay`, which always stay

export function painter(canvas: HTMLCanvasElement, list: string[], stay: number, ready: () => void): Painter {
  const n = list.length, g = canvas.getContext('2d')!
  const blobs: (Blob | undefined)[] = list.map(() => undefined), tried = new Set<number>()
  const bitmaps = new Map<number, ImageBitmap>(), busy = new Set<number>()
  const stopped = new AbortController()
  let live = true, now = 0, shown = -1, sharp = false, light = Infinity, wanted: number[] = []
  const wrap = (i: number) => ((i % n) + n) % n
  const gap = (i: number) => { const d = Math.abs(i - now) % n; return Math.min(d, n - d) }

  const decode = () => {
    while (busy.size < 4) {
      const i = wanted.shift()
      if (i === undefined) return
      const blob = blobs[i]
      if (!blob || bitmaps.has(i) || busy.has(i)) continue
      busy.add(i)
      createImageBitmap(blob).then((b) => {
        if (!live) return b.close()
        bitmaps.set(i, b)
        const loose = [...bitmaps.keys()].filter((k) => k % stay)
        if (loose.length > KEEP) {
          const far = loose.reduce((x, y) => (gap(y) > gap(x) ? y : x))
          bitmaps.get(far)!.close()
          bitmaps.delete(far)
        }
        if (shown < 0 || gap(i) < gap(shown)) ready()
      }, () => { blobs[i] = undefined }).finally(() => { busy.delete(i); if (live) decode() })
    }
  }

  return {
    load(order) {
      const next = async () => {
        while (live && order.length) {
          const i = order.shift()!
          try { const r = await fetch(list[i]!, { signal: stopped.signal }); if (r.ok) blobs[i] = await r.blob() } catch { /* the closest picture stands in */ }
          if (!live) return
          tried.add(i)
          if (i % stay === 0) { wanted.push(i); decode() }
          if (gap(i) < AHEAD) ready()
        }
      }
      void next().then(() => Promise.all(Array.from({ length: 8 }, next)))
    },
    tried: (i) => tried.has(i),
    draw(at, v) {
      now = at
      // At speed the eye can't follow every picture, so take every second or fourth, but be there in time.
      const speed = Math.abs(v) * 16, step = speed > 3 ? 4 : speed > 1.2 ? 2 : 1, way = v < 0 ? -1 : 1
      const from = Math.round(at / step) * step
      wanted = []
      for (let k = 0; k < AHEAD / (step > 1 ? 2 : 1); k++) wanted.push(wrap(from + k * step * way))
      for (let k = 1; k < 4; k++) wanted.push(wrap(from - k * step * way))
      for (let k = 0; k < n; k += stay) wanted.push(k)
      decode()
      let best = -1
      for (const k of bitmaps.keys()) if (best < 0 || gap(k) < gap(best)) best = k
      if (best < 0 && blobs.some(Boolean)) { wanted.unshift(blobs.reduce((x, b, k) => (b && (x < 0 || gap(k) < gap(x)) ? k : x), -1)); decode() }
      const rest = !v
      if (best < 0 || (best === shown && (sharp || !rest))) return
      // Once the car has stopped, a slightly closer picture that arrives late must not make it twitch.
      if (rest && best !== shown && shown >= 0 && gap(shown) <= n / 120 && gap(best) >= 0.5) return
      const b = bitmaps.get(best)!
      // The real photos are larger than the rest. They get their full size once the car rests, because changing the size of
      // the canvas on the move costs time.
      light = Math.min(light, b.width)
      const w = rest ? b.width : light, h = Math.round((w * b.height) / b.width)
      if (canvas.width !== w) { canvas.width = w; canvas.height = h } else g.clearRect(0, 0, w, h)
      g.drawImage(b, 0, 0, w, h)
      shown = best
      sharp = w === b.width
    },
    stop() {
      live = false
      stopped.abort()
      for (const b of bitmaps.values()) b.close()
      bitmaps.clear()
    },
  }
}
