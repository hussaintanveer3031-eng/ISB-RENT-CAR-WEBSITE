/**
 * Draws a turntable set on a canvas. The set has a picture every 5 degrees. Between two pictures the painter moves the
 * points of both to where they belong at that angle, so the car turns smoothly and stays sharp. Without WebGL 2, or
 * without the file that says how the points move, it shows the nearest picture.
 */
export interface Painter {
  load(order: number[]): void
  tried(i: number): boolean
  /** Shows the car at this position, or the closest to it that has arrived. `ready` is called when a better one is there. */
  draw(at: number): void
  stop(): void
}

// Grid of the movement file, and the pixels (in a 2100 px wide picture) that its largest value stands for.
const COLS = 56, ROWS = 34, REACH = 128
const KEEP = 12 // decoded pictures kept ready

const VERT = `#version 300 es
out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`
const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o; uniform sampler2D a, b, move; uniform float t;
const vec2 K = vec2(${REACH}. / 2100., ${REACH}. / 1260.);
void main(){
  vec2 p = uv, q = uv;
  for (int i = 0; i < 3; i++) { p = uv - t * K * texture(move, p).xy; q = uv - (1. - t) * K * texture(move, q).zw; }
  o = mix(texture(a, p, -.4), texture(b, q, -.4), smoothstep(.2, .8, t));
}`

export function painter(canvas: HTMLCanvasElement, list: string[], flow: string | null, ready: () => void): Painter {
  const n = list.length
  const blobs: (Blob | undefined)[] = list.map(() => undefined), tried = new Set<number>()
  const bitmaps = new Map<number, ImageBitmap>(), busy = new Set<number>()
  let live = true, now = 0, moves: Int8Array | null = null
  const gl = flow ? canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false }) : null
  const g2 = gl ? null : canvas.getContext('2d')
  const textures = new Map<number, WebGLTexture>()
  let moveTexture: WebGLTexture | null = null, movePair = -1, time: WebGLUniformLocation | null = null

  if (gl) {
    const program = gl.createProgram()
    for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(kind)!
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      gl.attachShader(program, sh)
    }
    gl.linkProgram(program)
    gl.useProgram(program)
    ;['a', 'b', 'move'].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(program, k), i))
    time = gl.getUniformLocation(program, 't')
    moveTexture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, moveTexture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8_SNORM, COLS, ROWS, 0, gl.RGBA, gl.BYTE, null)
    smooth(gl, gl.LINEAR)
  }

  const gap = (i: number) => { const d = Math.abs(i - now) % n; return Math.min(d, n - d) }
  const decode = (i: number) => {
    const blob = blobs[i]
    if (!blob || bitmaps.has(i) || busy.has(i) || busy.size > 5) return
    busy.add(i)
    createImageBitmap(blob, { premultiplyAlpha: 'premultiply' }).then((b) => {
      if (!live) return b.close()
      bitmaps.set(i, b)
      // Drop the pictures that are furthest from where the car is now.
      while (bitmaps.size > KEEP) {
        const far = [...bitmaps.keys()].reduce((x, y) => (gap(y) > gap(x) ? y : x))
        bitmaps.get(far)!.close()
        bitmaps.delete(far)
        const old = textures.get(far)
        if (old) { gl?.deleteTexture(old); textures.delete(far) }
      }
      ready()
    }, () => { blobs[i] = undefined }).finally(() => busy.delete(i))
  }
  const texture = (i: number) => {
    let tx = textures.get(i)
    if (!tx && gl) {
      tx = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tx)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmaps.get(i)!)
      gl.generateMipmap(gl.TEXTURE_2D)
      smooth(gl, gl.LINEAR_MIPMAP_LINEAR)
      textures.set(i, tx)
    }
    return tx!
  }

  const paint = (i: number, j: number, t: number) => {
    const b = bitmaps.get(i)!
    if (!gl) {
      if (canvas.width !== b.width) { canvas.width = b.width; canvas.height = b.height }
      g2?.clearRect(0, 0, b.width, b.height)
      g2?.drawImage(b, 0, 0)
      return
    }
    // As many pixels as the screen can show, and no more than the picture has.
    const w = Math.min(b.width, Math.round(canvas.clientWidth * window.devicePixelRatio)) || b.width, h = Math.round((w * b.height) / b.width)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    gl.viewport(0, 0, w, h)
    if (t && moves && movePair !== i) {
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, moveTexture)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl.RGBA, gl.BYTE, moves, i * COLS * ROWS * 4)
      movePair = i
    }
    ;[i, j].forEach((k, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture(k)) })
    gl.uniform1f(time, t)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  return {
    load(order) {
      const next = async () => {
        while (live && order.length) {
          const i = order.shift()!
          try { const r = await fetch(list[i]!); if (r.ok) blobs[i] = await r.blob() } catch { /* the nearest picture stands in */ }
          tried.add(i)
          ready()
        }
      }
      void next().then(() => Promise.all(Array.from({ length: 10 }, next)))
      if (gl && flow) fetch(flow)
        .then((r) => new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
        .then((b) => { moves = new Int8Array(b); ready() }, () => {})
    },
    tried: (i) => tried.has(i),
    draw(at) {
      const back = at < now ? -1 : 1
      now = at
      const i = Math.floor(at) % n, j = (i + 1) % n, t = moves ? at - Math.floor(at) : 0
      const want = t ? [i, j] : [Math.round(at) % n]
      for (const k of [...want, ...[1, 2, 3, 4].map((d) => (((back > 0 ? j : i) + d * back) % n + n) % n)]) decode(k)
      if (want.every((k) => bitmaps.has(k))) { return paint(want[0]!, want[1] ?? want[0]!, t) }
      // Still on its way: the closest picture there is.
      let best = -1
      for (const k of bitmaps.keys()) if (best < 0 || gap(k) < gap(best)) best = k
      if (best >= 0) paint(best, best, 0)
      else for (let d = 1; d < n / 2; d++) if (blobs[(i + d) % n]) { decode((i + d) % n); break }
    },
    stop() {
      live = false
      for (const b of bitmaps.values()) b.close()
      for (const t of textures.values()) gl?.deleteTexture(t)
      bitmaps.clear(); textures.clear()
    },
  }
}

function smooth(gl: WebGL2RenderingContext, min: number) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
}
