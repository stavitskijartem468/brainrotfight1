import { scripts, ramp } from './poses.js'
import { load } from './actors.js'
const scene = new THREE.Scene(),
  camera = new THREE.OrthographicCamera(-8 / 9, 8 / 9, 0.5, -0.5, 0.1, 30)
const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#models'),
  alpha: true,
  antialias: true,
})
renderer.outputEncoding = THREE.sRGBEncoding
renderer.setSize(1600, 900, false)
camera.position.z = 5
scene.add(new THREE.HemisphereLight(0xfffaff, 0xb7c5ed, 1.52))
function light(color, power, x, y, z) {
  const l = new THREE.DirectionalLight(color, power)
  l.position.set(x, y, z)
  scene.add(l)
}
light(0xfff6df, 1.64, 3, 5, 5)
light(0x90eeff, 3, -2, 2, -4)
const actors = {}
export async function setup() {
  await Promise.all(
    Object.entries(scripts).map(async ([id, script]) => {
      const a = (actors[id] = await load(id, script))
      scene.add(a.root)
    }),
  )
}
export function stage(shots, { angle, fixed, type }) {
  for (const a of Object.values(actors)) a.root.visible = false
  for (const { id, t, side, vs, gap } of shots) {
    const a = actors[id],
      { x, y, spin } = a.pose(t),
      shark = id === 'shark'
    const wide = ramp(0.12, 0.415, t) - ramp(0.68, 0.91, t)
    let scale = vs ? 0.625 : 0.79
    if (shark) {
      scale = fixed || angle ? 0.55 : 0.78 - 0.218 * wide
      if (vs) scale = angle ? 0.351 : 0.475
    }
    const root = a.root
    root.visible = true
    root.scale.setScalar(scale / scripts[id].height)
    const yaw = shark ? side * 0.63 : side * 0.79 - Math.PI / 2
    root.rotation.set(0.065, yaw + side * spin + angle, 0, 'XYZ')
    const offset = vs ? 0.45 + gap / 900 : type ? 0.207 : 0
    root.position.set(side * (x - offset), (vs ? -0.23 : -0.39) + scale * y, 0)
  }
  renderer.render(scene, camera)
}
