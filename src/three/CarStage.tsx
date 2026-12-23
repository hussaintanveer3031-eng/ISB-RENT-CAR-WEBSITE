import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { reducedMotion } from '../lib'
import { buildCar, SPECS, type CarModel, type Shape } from './car'
import { contactShadow, makeRenderer, studioEnv } from './studio'

export type View = 'three' | 'front' | 'side' | 'rear'
// Angle round the car, measured from the nose.
export const ANGLE: Record<View, number> = { three: 0.66, front: 0, side: Math.PI / 2, rear: Math.PI }

interface Props {
  shape: Shape
  color?: string
  /** Turn to a named view. */
  view?: View
  /** Or follow an angle that changes every frame, such as the scroll position. */
  angle?: () => number
  drag?: boolean
  /** Put the wheels low in the frame, on the turntable drawn behind it. */
  stand?: boolean
  label: string
}

export default function CarStage({ shape, color = '#e9eaec', view = 'three', angle, drag, stand, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef({ view, angle, model: null as CarModel | null, turnTo: (_: View) => {}, load: (_: Shape, __: string) => {} })
  const [failed, setFailed] = useState(false)
  live.current.angle = angle

  useEffect(() => {
    const el = canvas.current!, me = live.current
    let renderer: THREE.WebGLRenderer
    try { renderer = makeRenderer(el) } catch { setFailed(true); return }
    const scene = new THREE.Scene()
    const env = studioEnv(renderer)
    scene.environment = env
    const key = new THREE.DirectionalLight('#ffffff', 1.1)
    key.position.set(4, 7, 5)
    scene.add(key)
    const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 100)
    const target = new THREE.Vector3()
    let shadow: ReturnType<typeof contactShadow> | undefined
    let dist = 10, len = 4.6, high = 1.5, theta = ANGLE[me.view], goal = theta, spin = 0, raf = 0, visible = true
    const still = reducedMotion()

    const fit = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.clearViewOffset()
      camera.updateProjectionMatrix()
      const t = Math.tan(THREE.MathUtils.degToRad(12))
      dist = Math.max((len * 1.16) / 2 / (t * camera.aspect), (high * 1.7) / 2 / t) + len * 0.32
      if (controls) { controls.minDistance = dist * 0.7; controls.maxDistance = dist * 1.25 }
      place()
      if (stand) {
        camera.updateMatrixWorld()
        const wheels = (1 - new THREE.Vector3(0, 0, 0).project(camera).y) / 2
        camera.setViewOffset(w, h, 0, (wheels - 0.9) * h, w, h)
      }
    }
    const place = () => {
      camera.position.set(Math.cos(theta) * dist, target.y + dist * 0.12, Math.sin(theta) * dist)
      camera.lookAt(target)
    }
    const controls = drag ? new OrbitControls(camera, el) : null
    let held = false
    if (controls) {
      controls.enablePan = false
      controls.enableZoom = false
      controls.enableDamping = true
      controls.minPolarAngle = 0.9
      controls.maxPolarAngle = Math.PI / 2 - 0.02
      controls.addEventListener('start', () => { held = true })
      el.style.touchAction = 'pan-y'
    }
    me.load = (s, c) => {
      if (me.model) { scene.remove(me.model.group); me.model.dispose() }
      if (shadow) { scene.remove(shadow); shadow.material.map?.dispose(); shadow.material.dispose(); shadow.geometry.dispose() }
      me.model = buildCar(s, c)
      const spec = SPECS[s]
      len = spec.len
      high = Math.max(...spec.roof.map((r) => r[1]))
      target.set(0, high * 0.48, 0)
      controls?.target.copy(target)
      shadow = contactShadow(spec.len, spec.width)
      scene.add(me.model.group, shadow)
      fit()
    }
    me.turnTo = (v) => {
      theta = Math.atan2(camera.position.z, camera.position.x)
      let d = ANGLE[v] - theta
      d = Math.atan2(Math.sin(d), Math.cos(d))
      goal = theta + d
      held = false
    }
    const clock = new THREE.Timer()
    const frame = (now: number) => {
      raf = visible ? requestAnimationFrame(frame) : 0
      clock.update(now)
      const dt = Math.min(clock.getDelta(), 0.05)
      if (held && controls) controls.update()
      else {
        if (me.angle) goal = me.angle()
        const step = (goal - theta) * (still ? 1 : 1 - Math.exp(-dt * 5))
        theta += step
        spin += step
        me.model?.wheels.forEach((w) => { w.rotation.z = me.angle ? -spin * 2.5 : 0 })
        place()
        controls?.target.copy(target)
      }
      renderer.render(scene, camera)
    }
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(frame)
    })
    io.observe(el)
    return () => {
      cancelAnimationFrame(raf); visible = false
      ro.disconnect(); io.disconnect(); controls?.dispose()
      me.model?.dispose(); me.model = null
      env.dispose(); renderer.dispose()
    }
  }, [drag, stand])

  useEffect(() => { live.current.load(shape, color) }, [shape, drag]) // eslint-disable-line
  useEffect(() => { live.current.model?.setPaint(color) }, [color])
  useEffect(() => { live.current.view = view; live.current.turnTo(view) }, [view])

  if (failed) return <p className="stage-fail">This browser cannot show 3D. The photos still work.</p>
  return <canvas ref={canvas} className="fill" role="img" aria-label={label} />
}
