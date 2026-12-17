import { profiles, placement } from './profiles.js'
import { scripts, ramp } from './poses.js'
import { load } from './actors.js'
const scene = new THREE.Scene(),
  camera = new THREE.OrthographicCamera(-8 / 9, 8 / 9, 0.5, -0.5, 0.1, 30)
const renderer =
  globalThis.arenaRenderer ??
  new THREE.WebGLRenderer({
    canvas: document.querySelector('#models'),
    alpha: true,
    antialias: true,
  })
renderer.outputEncoding = THREE.sRGBEncoding
if (!globalThis.arenaRenderer) renderer.setSize(1600, 900, false)
camera.position.z = 5
scene.add(new THREE.HemisphereLight(0xfffaff, 0xb7c5ed, 1.52))
function light(color, power, x, y, z) {
  const l = new THREE.DirectionalLight(color, power)
  l.position.set(x, y, z)
  scene.add(l)
}
light(0xfff6df, 1.64, 3, 5, 5)
light(0x90eeff, 3, -2, 2, -4)
export const actors = {}
export async function setup(progress) {
  const ids = Object.keys(scripts)
  let loaded = 0
  await Promise.all(
    Object.entries(scripts).map(async ([id, script]) => {
      const a = (actors[id] = await load(id, script))
      scene.add(a.root)
      progress(++loaded, ids.length)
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
    const profile = profiles[id]
    let scale = vs ? profile.vs : profile.solo
    if (angle && !shark && id !== 'patapim') scale *= 0.81
    if (shark) {
      scale = fixed || angle ? 0.55 : 0.78 - 0.218 * wide
      if (vs) scale = angle ? 0.351 : 0.475
    }
    const root = a.root
    root.visible = true
    root.scale.setScalar(scale / scripts[id].height)
    const yaw = side * profile.yaw + profile.origin
    root.rotation.set(0.065, yaw + side * spin + angle, 0, 'XYZ')
    const offset = placement(profile, vs, gap, type)
    root.position.set(
      side * (x - offset),
      (vs ? -0.23 + profile.floor : -0.39 + profile.soloFloor) + scale * y,
      0,
    )
  }
  renderer.render(scene, camera)
}

export async function prepare(id, current = () => true) {
  if (actors[id]) return
  const actor = await load(id, scripts[id])
  if (!current()) return disposeActors([actor])
  actors[id] = actor
  scene.add(actor.root)
}

export function release() {
  disposeActors(Object.values(actors))
  for (const key of Object.keys(actors)) delete actors[key]
  renderer.renderLists.dispose()
}
function disposeActors(list) {
  const disposable = new Set()
  for (const actor of list) {
    scene.remove(actor.root)
    actor.root.traverse((node) => {
      if (!node.isMesh) return
      disposable.add(node.geometry)
      if (node.skeleton) disposable.add(node.skeleton)
      for (const mat of [node.material].flat()) {
        disposable.add(mat)
        for (const value of Object.values(mat)) if (value?.isTexture) disposable.add(value)
      }
    })
  }
  for (const resource of disposable) {
    resource.dispose()
    if (resource.isTexture) resource.image?.close?.()
  }
}

export function resultStage(id, motion, phase) {
  for (const actor of Object.values(actors)) actor.root.visible = false
  const actor = actors[id],
    p = profiles[id]
  const rise = actor.pose(phase, motion) || 0
  const root = actor.root
  root.visible = true
  const height = id === 'croc' ? 0.86 : p.vs * 0.92
  root.scale.setScalar(height / scripts[id].height)
  root.rotation.set(0.065, p.yaw + p.origin, 0)
  root.position.set(-0.37, -0.258 + p.floor + rise, 0)
  renderer.render(scene, camera)
}
