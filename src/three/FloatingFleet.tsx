import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import { type Car, floating, reducedMotion } from '../lib'
import { makeRenderer } from './studio'

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const DEPTH = 2.3

/** Every car in the fleet, floating in a spiral. Scrolling the section flies the camera through them. */
export default function FloatingFleet({ cars, track }: { cars: Car[]; track: React.RefObject<HTMLElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const go = useRef(useNavigate())
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = canvas.current!
    let renderer: THREE.WebGLRenderer
    try { renderer = makeRenderer(el) } catch { setFailed(true); return }
    renderer.toneMapping = THREE.NoToneMapping
    const still = reducedMotion()
    const scene = new THREE.Scene()
    scene.fog = new THREE.Fog('#0a0a0b', 9, 44)
    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 140)
    const loader = new THREE.TextureLoader()
    const geo = new THREE.PlaneGeometry(1, 1)
    const items: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; angle: number; r: number; z: number; phase: number; car: Car }[] = []

    // Featured cars come first, so they are nearest to the camera when the page opens.
    const order = [...cars].sort((a, b) => Number(!!b.spin) - Number(!!a.spin) || Number(b.featured) - Number(a.featured) || a.sort - b.sort)
    order.forEach((car, i) => {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      const mesh = new THREE.Mesh(geo, mat)
      loader.load(floating(car), (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 4
        mat.map = t
        mat.needsUpdate = true
        const { width, height } = t.image as { width: number; height: number }
        const w = car.shape === 'bus' ? 4.5 : car.shape === 'hatch' ? 3.3 : 4
        mesh.scale.set(w, (w * height) / width, 1)
        mesh.userData.ready = true
      })
      // One car floats close to the middle. The rest spiral away behind it.
      items.push({ mesh, angle: i * GOLDEN + 0.5, r: i ? 3.8 + (i % 5) * 0.55 + i * 0.13 : 0, z: i ? -4.6 - i * DEPTH * 0.62 : -1.4, phase: i * 1.7, car })
      scene.add(mesh)
    })
    const far = items.length * DEPTH * 0.62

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
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      // Keep the whole spiral in view on tall phone screens.
      camera.fov = w < h ? 62 : 46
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
    const frame = (now: number) => {
      raf = visible ? requestAnimationFrame(frame) : 0
      clock.update(now)
      const t = still ? 0 : clock.getElapsed(), dt = Math.min(clock.getDelta(), 0.05)
      const box = track.current?.getBoundingClientRect()
      const target = box ? clamp(-box.top / Math.max(1, box.height - window.innerHeight), 0, 1) : 0
      scroll += (target - scroll) * (still ? 1 : Math.min(1, dt * 6))
      eased.lerp(inside && !still ? pointer : new THREE.Vector2(), Math.min(1, dt * 3))
      camera.position.set(eased.x * 0.9, eased.y * 0.5, 5 - scroll * (far + 4))
      camera.rotation.set(eased.y * 0.03, -eased.x * 0.05, scroll * 0.35)
      hover = inside ? pick() : undefined
      el.style.cursor = hover ? 'pointer' : ''
      for (const it of items) {
        const a = it.angle + scroll * 0.6, near = camera.position.z - it.z
        it.mesh.position.set(Math.cos(a) * it.r * spreadX, Math.sin(a) * it.r * spreadY + Math.sin(t * 0.7 + it.phase) * 0.14, it.z)
        it.mesh.rotation.set(0, Math.sin(t * 0.35 + it.phase) * 0.16 - Math.cos(a) * 0.22, Math.sin(t * 0.5 + it.phase) * 0.025)
        const goal = it.mesh.userData.ready ? clamp((near - 1.2) / 2.2, 0, 1) : 0
        const m = it.mesh.material
        m.opacity += (goal - m.opacity) * (still ? 1 : Math.min(1, dt * 4))
        m.color.setScalar(it === hover ? 1.12 : 1)
      }
      renderer.render(scene, camera)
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
      cancelAnimationFrame(raf); visible = false
      ro.disconnect(); io.disconnect()
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      el.removeEventListener('click', click)
      items.forEach((i) => { i.mesh.material.map?.dispose(); i.mesh.material.dispose() })
      geo.dispose(); dust.dispose(); dustMat.dispose(); renderer.dispose()
    }
  }, [cars, track])

  if (failed)
    return <div className="float-fallback" aria-hidden="true">{cars.slice(0, 12).map((c) => <img key={c.slug} src={floating(c)} alt="" />)}</div>
  return <canvas ref={canvas} className="fill" aria-hidden="true" />
}
