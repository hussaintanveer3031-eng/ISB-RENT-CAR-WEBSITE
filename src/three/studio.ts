import * as THREE from 'three'

/** A dark photo studio: long softboxes overhead and at the sides, drawn once into an environment map. */
export function studioEnv(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#0a0b0d')
  const box = (w: number, h: number, power: number, p: [number, number, number], tint = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(...p)
    m.lookAt(0, 0, 0)
    scene.add(m)
  }
  box(9, 2.2, 9, [0, 7, 0])
  box(10, 1.1, 5, [0, 3.2, 8])
  box(10, 1.1, 5, [0, 3.2, -8])
  box(2, 4, 4, [9, 3, 3])
  box(2, 4, 3, [-9, 3, -3])
  box(5, 0.5, 3, [-7, 1, 6], '#ff4350')
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: '#121316' }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -1.5
  scene.add(floor)
  const pm = new THREE.PMREMGenerator(renderer)
  const env = pm.fromScene(scene, 0.02).texture
  pm.dispose()
  scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
  return env
}

/** Soft contact shadow, so cars do not look pasted onto the page. */
export function contactShadow(len: number, width: number, opacity = 0.75) {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const g = c.getContext('2d')!
  g.filter = 'blur(12px)'
  g.fillStyle = '#000'
  g.beginPath(); g.roundRect(30, 28, 196, 72, 24); g.fill()
  const tex = new THREE.CanvasTexture(c)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 1.3, width * 1.75), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.004
  return m
}

export function makeRenderer(canvas: HTMLCanvasElement, antialias = true) {
  const r = new THREE.WebGLRenderer({ canvas, antialias, alpha: true, powerPreference: 'high-performance' })
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  r.toneMapping = THREE.ACESFilmicToneMapping
  r.toneMappingExposure = 1
  return r
}
