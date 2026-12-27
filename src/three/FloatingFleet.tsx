import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import site from '../data/site.json'
import { type Car, floating, reducedMotion } from '../lib'
import { makeRenderer } from './studio'

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const DEPTH = 2.3
/** The six cars on the first screen, in order: one large in the middle, the others set round it. */
const LEAD = site.lead
// Place of each lead car as [x, y, z, width] on a wide screen, and then on a phone.
const WIDE = [[1.2, -0.6, -1.2, 4.6], [-4.7, -0.25, -4.2, 4], [2.6, 2.35, -11, 3.8], [-1.5, 1.6, -9, 3.8], [7.3, 1.85, -10, 3.9], [-9.4, 1.9, -10, 3.9]] as const
const TALL = [[0.05, 0.25, -1.6, 3.5], [-1.75, 3.1, -7, 2.9], [1.8, 3.2, -7.4, 2.9], [0, 5.2, -12, 3], [3.5, 1.3, -7.5, 2.9], [-3.3, 1.2, -7, 2.9]] as const

/** Every car in the fleet, floating in a spiral. Scrolling the section flies the camera through them. */
export default function FloatingFleet({ cars, track, onReady }: { cars: Car[]; track: React.RefObject<HTMLElement | null>; onReady: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const go = useRef(useNavigate())
  const ready = useRef(onReady)
  ready.current = onReady
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = canvas.current!
    let renderer: THREE.WebGLRenderer
    // Flat photos have soft edges of their own, so edge smoothing would only cost time.
    try { renderer = makeRenderer(el, false) } catch { setFailed(true); ready.current(); return }
    renderer.toneMapping = THREE.NoToneMapping
    const still = reducedMotion()
    const scene = new THREE.Scene()
    scene.fog = new THREE.Fog('#1c1c1f', 9, 46)
    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 140)
    // Photos are unpacked away from the main thread, so a new one never holds up the scroll.
    const loader = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
    const geo = new THREE.PlaneGeometry(1, 1), finer = { value: -0.7 }
    const items: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; i: number; angle: number; r: number; z: number; phase: number; car: Car }[] = []

    const photo = (src: string, then: (t: THREE.Texture) => void, failed?: () => void) => loader.load(src, (b) => {
      if (!live) return b.close()
      const t = new THREE.Texture(b)
      t.flipY = false
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 2
      t.needsUpdate = true
      t.addEventListener('dispose', () => b.close())
      then(t)
    }, undefined, failed)
    /** Close to the camera a car gets its full-size photo. Once it has gone past, that memory is freed. */
    let loading = 0, live = true
    const sharpen = (it: (typeof items)[number], close: boolean, gone: boolean) => {
      const { userData } = it.mesh, m = it.mesh.material, src = it.car.photo_cutout
      if (close && !userData.full && src && userData.ready && loading < 1) {
        loading++
        userData.full = 'loading'
        photo(src, (t) => {
          loading--
          renderer.initTexture(t)
          userData.full = t
          m.map = t
        }, () => { loading--; userData.full = 'none' })
      } else if (gone && userData.full instanceof THREE.Texture && m.opacity < 0.01) {
        m.map = userData.small as THREE.Texture
        userData.full.dispose()
        userData.full = undefined
      }
    }

    // The best photos open the page. If one is hidden on the dashboard, a featured car takes its place.
    const rank = (c: Car) => { const i = LEAD.indexOf(c.slug); return i < 0 || !c.photo_cutout ? LEAD.length : i }
    const order = [...cars].sort((a, b) => rank(a) - rank(b) || Number(!!b.photo_cutout) - Number(!!a.photo_cutout) || Number(b.featured) - Number(a.featured) || a.sort - b.sort)
    // The cars on the first screen load first, and the others in the order they fly past.
    const queue: (() => void)[] = []
    const next = () => queue.shift()?.()
    order.forEach((car, i) => {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, alphaTest: 0.004, depthWrite: false })
      // Take a slightly finer step of the picture than usual, so a moving car keeps its edges. A slow computer skips this.
      mat.onBeforeCompile = (sh) => { sh.uniforms.finer = finer; sh.fragmentShader = 'uniform float finer;\n' + sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, finer )')) }
      const mesh = new THREE.Mesh(geo, mat)
      const start = () => photo(floating(car), (t) => {
        mesh.userData.small = t
        mat.map ??= t
        mat.needsUpdate = true
        const { width, height } = t.image as { width: number; height: number }
        mesh.userData.ratio = height / width
        size(items[i]!)
        mesh.userData.ready = true
        if (i === 0) ready.current()
        next()
      }, next)
      queue.push(start)
      // The rest wait out of sight and stream past in a spiral once you scroll.
      const n = i - LEAD.length
      items.push({ mesh, i, angle: i * GOLDEN + 0.5, r: 3.9 + (i % 5) * 0.6, z: -15 - n * DEPTH * 0.62, phase: i * 1.7, car })
      scene.add(mesh)
    })
    for (let i = 0; i < LEAD.length; i++) next()
    const far = 15 + (items.length - LEAD.length) * DEPTH * 0.62

    // Dust gives the empty space some depth.
    const dust = new THREE.BufferGeometry()
    const p = new Float32Array(900)
    for (let i = 0; i < p.length; i += 3) { p[i] = (Math.random() - 0.5) * 34; p[i + 1] = (Math.random() - 0.5) * 20; p[i + 2] = -Math.random() * (far + 10) }
    dust.setAttribute('position', new THREE.BufferAttribute(p, 3))
    const dustMat = new THREE.PointsMaterial({ color: '#8d939c', size: 0.035, transparent: true, opacity: 0.55 })
    scene.add(new THREE.Points(dust, dustMat))

    const pointer = new THREE.Vector2(), eased = new THREE.Vector2(), ray = new THREE.Raycaster()
    let hover: (typeof items)[number] | undefined
    let inside = false, spreadX = 1, spreadY = 1, scroll = 0, raf = 0, visible = true
    let tall = false, zoom = 1000
    const size = (it: (typeof items)[number]) => {
      const w = (tall ? TALL : WIDE)[it.i]?.[3] ?? (it.car.shape === 'bus' ? 4.5 : it.car.shape === 'hatch' ? 3.3 : 4)
      it.mesh.scale.set(w, w * ((it.mesh.userData.ratio as number | undefined) ?? 0.6), 1)
    }
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      // Keep the whole spiral in view on tall phone screens.
      camera.fov = w < h ? 62 : 46
      tall = w < h
      zoom = (h * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
      items.forEach(size)
      spreadX = clamp(camera.aspect * 0.78, 0.42, 1.35); spreadY = w < h ? 1.15 : 0.72
      // The headline sits at the bottom, so the flight path is centred higher up.
      camera.setViewOffset(w, h, w < h ? 0 : -w * 0.06, h * (w < h ? 0.15 : 0.17), w, h)
    }
    const clamp = THREE.MathUtils.clamp
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      inside = e.pointerType === 'mouse'
    }
    const leave = () => { inside = false }
    const pick = () => {
      ray.setFromCamera(pointer, camera)
      const hit = ray.intersectObjects(items.filter((i) => i.mesh.material.opacity > 0.5).map((i) => i.mesh))[0]
      return items.find((i) => i.mesh === hit?.object)
    }
    const click = (e: MouseEvent) => {
      const b = el.getBoundingClientRect()
      pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      const it = pick()
      if (it) go.current(`/fleet/${it.car.slug}`)
    }

    const clock = new THREE.Timer()
    let last = 0, slow = 16, wait = 0
    const frame = (now: number) => {
      raf = visible ? requestAnimationFrame(frame) : 0
      clock.update(now)
      const t = still ? 0 : clock.getElapsed(), dt = Math.min(clock.getDelta(), 0.25)
      const box = track.current?.getBoundingClientRect()
      const target = box ? clamp(-box.top / Math.max(1, box.height - window.innerHeight), 0, 1) : 0
      scroll += (target - scroll) * (still ? 1 : Math.min(1, dt * 6))
      eased.lerp(inside && !still ? pointer : new THREE.Vector2(), Math.min(1, dt * 3))
      camera.position.set(eased.x * 0.9, eased.y * 0.5, 5 - scroll * (far - 14))
      camera.rotation.set(eased.y * 0.03, -eased.x * 0.05, scroll * 0.35)
      hover = inside ? pick() : undefined
      el.style.cursor = hover ? 'pointer' : ''
      for (const it of items) {
        const a = it.angle + scroll * 0.6, lead = (tall ? TALL : WIDE)[it.i], z = lead ? lead[2] : it.z, near = camera.position.z - z
        const x = lead ? lead[0] * (tall ? 1 : Math.min(1.15, camera.aspect / 1.6)) : Math.cos(a) * it.r * spreadX, y = lead ? lead[1] : Math.sin(a) * it.r * spreadY
        it.mesh.position.set(x, y + Math.sin(t * 0.7 + it.phase) * (lead ? 0.08 : 0.14), z)
        it.mesh.rotation.set(0, Math.sin(t * 0.35 + it.phase) * 0.16 - Math.cos(a) * 0.22, Math.sin(t * 0.5 + it.phase) * 0.025)
        const goal = it.mesh.userData.ready ? clamp((near - 2.5) / 1.6, 0, 1) * (lead ? 1 : clamp((scroll - 0.02) / 0.1, 0, 1)) : 0
        // Its width on the screen in real pixels tells which photo it needs.
        sharpen(it, near > 2 && (it.mesh.scale.x * zoom) / near > (finer.value ? 520 : 740), near < 1 || near > 16)
        const m = it.mesh.material
        m.opacity += (goal - m.opacity) * (still ? 1 : Math.min(1, dt * 4))
        m.color.setScalar(it === hover ? 1.12 : 1)
        it.mesh.visible = m.opacity > 0.004
      }
      renderer.render(scene, camera)
      // On a slow computer an even flow matters more than the last pixel: draw fewer of them, but never
      // fewer than one for each point of the page, which would look soft.
      const ms = now - last
      last = now
      if (ms < 120) slow += (ms - slow) * 0.06
      if (slow > 24 && ++wait > 25) {
        finer.value = 0
        if (renderer.getPixelRatio() > 1) renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() * 0.8))
        renderer.setSize(el.clientWidth, el.clientHeight, false)
        wait = 0
      }
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(frame)
    })
    io.observe(el)
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    el.addEventListener('click', click)
    return () => {
      cancelAnimationFrame(raf); visible = false; live = false
      ro.disconnect(); io.disconnect()
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      el.removeEventListener('click', click)
      items.forEach((i) => { i.mesh.material.map?.dispose(); (i.mesh.userData.small as THREE.Texture | undefined)?.dispose(); i.mesh.material.dispose() })
      geo.dispose(); dust.dispose(); dustMat.dispose(); renderer.dispose()
    }
  }, [cars, track])

  if (failed)
    return <div className="float-fallback" aria-hidden="true">{cars.slice(0, 12).map((c) => <img key={c.slug} src={floating(c)} alt="" />)}</div>
  return <canvas ref={canvas} className="fill" aria-hidden="true" />
}
